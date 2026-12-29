# All R2 buckets, private, each with its own access key. To add one, add an entry to "buckets" where
# the module is used.
resource "cloudflare_r2_bucket" "this" {
  for_each = var.buckets

  account_id = var.account_id
  name       = each.value.name
  location   = each.value.location

  lifecycle {
    prevent_destroy = true
  }
}

# The access keys below cannot change these rules. The Cloudflare account and Terraform can.
resource "cloudflare_r2_bucket_lock" "this" {
  for_each = { for key, bucket in var.buckets : key => bucket if length(bucket.lock_days) > 0 }

  account_id  = var.account_id
  bucket_name = cloudflare_r2_bucket.this[each.key].name

  rules = [for prefix, days in each.value.lock_days : {
    id      = "Lock ${prefix} for ${days} days"
    enabled = true
    prefix  = prefix
    condition = {
      type            = "Age"
      max_age_seconds = days * 24 * 60 * 60
    }
  }]
}

resource "cloudflare_r2_bucket_lifecycle" "this" {
  for_each = { for key, bucket in var.buckets : key => bucket if length(bucket.expire_after_days) > 0 }

  account_id  = var.account_id
  bucket_name = cloudflare_r2_bucket.this[each.key].name

  rules = [for prefix, days in each.value.expire_after_days : {
    id         = "Delete ${prefix} after ${days} days"
    enabled    = true
    conditions = { prefix = prefix }
    delete_objects_transition = {
      condition = {
        type    = "Age"
        max_age = days * 24 * 60 * 60 # seconds
      }
    }
  }]
}

# Reads, writes and lists objects of a bucket. The filter may match other names too.
data "cloudflare_account_api_token_permission_groups_list" "object_write" {
  account_id = var.account_id
  name       = urlencode(local.object_write)
}

locals {
  object_write = "Workers R2 Storage Bucket Item Write"
  object_write_id = one([
    for group in data.cloudflare_account_api_token_permission_groups_list.object_write.result :
    group.id if group.name == local.object_write
  ])
}

# Access key of a bucket. A leaked key exposes that bucket only.
resource "cloudflare_account_token" "this" {
  for_each = var.buckets

  account_id = var.account_id
  name       = "R2 ${cloudflare_r2_bucket.this[each.key].name}"

  policies = [{
    effect            = "allow"
    permission_groups = [{ id = local.object_write_id }]
    resources = jsonencode({
      "com.cloudflare.edge.r2.bucket.${var.account_id}_default_${each.value.name}" = "*"
    })
  }]
}

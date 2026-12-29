output "endpoint" {
  description = "S3 endpoint of the account's buckets."
  value       = "https://${var.account_id}.r2.cloudflarestorage.com"
}

output "buckets" {
  description = "Name and S3 access key of each bucket."
  value = {
    for key, bucket in cloudflare_r2_bucket.this : key => {
      name          = bucket.name
      access_key_id = cloudflare_account_token.this[key].id
      # R2 takes the SHA-256 of the token as the secret key.
      secret_access_key = sha256(cloudflare_account_token.this[key].value)
    }
  }
  sensitive = true
}

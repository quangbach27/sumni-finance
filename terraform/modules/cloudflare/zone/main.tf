# DNS zone of the apps and its settings. The records of the web and bare domains are in app-web, the
# API's and SSH's in tunnel.
resource "cloudflare_zone" "this" {
  account = {
    id = var.account_id
  }
  name = var.domain
  type = "full"
}

resource "cloudflare_zone_setting" "this" {
  for_each = {
    ssl              = "strict"
    always_use_https = "on"
  }

  zone_id    = cloudflare_zone.this.id
  setting_id = each.key
  value      = each.value
}

resource "cloudflare_dns_record" "extra" {
  for_each = var.extra_records

  zone_id  = cloudflare_zone.this.id
  type     = each.value.type
  name     = each.value.name
  content  = each.value.content
  priority = each.value.priority
  proxied  = false
  ttl      = var.ttl
}

# DNS zone of the apps, and the protection in front of the API:
#   browser -> WAF and rate limit -> Worker on the API domain -> <app>.ondigitalocean.app
# Only the API is proxied. The web app is a static site that is already on a CDN.
locals {
  api_domain = "${var.api_subdomain}.${var.domain}"

  # Paths the backend serves: /api/ for the apps, /public/ for webhooks. Used by both rules below.
  api_paths = "(starts_with(http.request.uri.path, \"/api/\") or starts_with(http.request.uri.path, \"/public/\"))"
}

resource "cloudflare_zone" "this" {
  account = {
    id = var.account_id
  }
  name = var.domain
  type = "full"
}

# DNS

resource "cloudflare_dns_record" "cname" {
  for_each = var.cname_targets

  zone_id = cloudflare_zone.this.id
  type    = "CNAME"
  name    = "${each.key}.${var.domain}"
  content = trimsuffix(each.value, ".")
  proxied = false
  ttl     = var.ttl
}

resource "cloudflare_dns_record" "apex" {
  for_each = merge(
    { for ip in var.apex_ipv4 : ip => "A" },
    { for ip in var.apex_ipv6 : ip => "AAAA" },
  )

  zone_id = cloudflare_zone.this.id
  type    = each.value
  name    = var.domain
  content = each.key
  proxied = false
  ttl     = var.ttl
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

# Before the cutover the API domain points straight at App Platform. Afterwards the Worker's custom
# domain owns the record.
resource "cloudflare_dns_record" "api" {
  count = var.api_through_worker ? 0 : 1

  zone_id = cloudflare_zone.this.id
  type    = "CNAME"
  name    = local.api_domain
  content = var.api_origin_host
  proxied = false
  ttl     = var.ttl
}

# API proxy

resource "cloudflare_workers_script" "api_proxy" {
  account_id         = var.account_id
  script_name        = "${var.name}-api-proxy"
  main_module        = "worker.js"
  content            = file("${path.module}/worker.js")
  compatibility_date = "2026-12-01"

  bindings = [
    {
      name = "ORIGIN_HOST"
      type = "plain_text"
      text = var.api_origin_host
    },
    {
      name = "ORIGIN_SECRET"
      type = "secret_text"
      text = var.origin_secret
    },
  ]
}

# The workers.dev address skips the WAF and the rate limit: it is only for testing before the cutover.
resource "cloudflare_workers_script_subdomain" "api_proxy" {
  account_id       = var.account_id
  script_name      = cloudflare_workers_script.api_proxy.script_name
  enabled          = !var.api_through_worker
  previews_enabled = false
}

# Creates the DNS record and the certificate of the API domain. The zone must be active.
resource "cloudflare_workers_custom_domain" "api" {
  count = var.api_through_worker ? 1 : 0

  account_id = var.account_id
  zone_id    = cloudflare_zone.this.id
  hostname   = local.api_domain
  service    = cloudflare_workers_script.api_proxy.script_name

  # Never expose the API before its rules exist.
  depends_on = [
    cloudflare_ruleset.firewall,
    cloudflare_ruleset.rate_limit,
  ]
}

# Protection. These run before the Worker.

resource "cloudflare_ruleset" "firewall" {
  zone_id = cloudflare_zone.this.id
  name    = "API firewall"
  kind    = "zone"
  phase   = "http_request_firewall_custom"

  rules = [{
    ref         = "api_allowed_paths"
    description = "Block everything on the API domain that is not an API path (scanners)"
    action      = "block"
    expression  = "(http.host eq \"${local.api_domain}\" and not ${local.api_paths} and http.request.uri.path ne \"/healthz\")"
    enabled     = true
  }]
}

# The Free plan allows one rule, with 10-second periods, that can match on the path but not the host.
resource "cloudflare_ruleset" "rate_limit" {
  zone_id = cloudflare_zone.this.id
  name    = "API rate limit"
  kind    = "zone"
  phase   = "http_ratelimit"

  rules = [{
    ref         = "api_per_ip"
    description = "Limit API requests per client IP"
    action      = "block"
    expression  = local.api_paths
    enabled     = true

    ratelimit = {
      characteristics     = ["cf.colo.id", "ip.src"]
      period              = 10
      requests_per_period = var.api_requests_per_10s
      mitigation_timeout  = 10
    }
  }]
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

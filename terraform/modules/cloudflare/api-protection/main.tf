# WAF and rate limit in front of the API domain.
locals {
  api_domain = "${var.api_subdomain}.${var.domain}"

  # Paths the backend serves: /api/ for the apps, /public/ for webhooks. Used by both rules below.
  api_paths = "(starts_with(http.request.uri.path, \"/api/\") or starts_with(http.request.uri.path, \"/public/\"))"
}

resource "cloudflare_ruleset" "firewall" {
  zone_id = var.zone_id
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
  zone_id = var.zone_id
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

# Tunnel from Cloudflare to the backend server. cloudflared runs there as a system
# service, so "localhost" below is the server itself.
locals {
  tunnel_target = "${cloudflare_zero_trust_tunnel_cloudflared.this.id}.cfargotunnel.com"
}

resource "cloudflare_zero_trust_tunnel_cloudflared" "this" {
  account_id = var.account_id
  name       = var.name
  config_src = "cloudflare"
}

resource "cloudflare_zero_trust_tunnel_cloudflared_config" "this" {
  account_id = var.account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.this.id

  config = {
    ingress = [
      {
        hostname = var.api_domain
        service  = "http://localhost:${var.api_port}"
      },
      {
        hostname = var.ssh_domain
        service  = "ssh://localhost:22"
      },
      {
        service = "http_status:404"
      },
    ]
  }
}

data "cloudflare_zero_trust_tunnel_cloudflared_token" "this" {
  account_id = var.account_id
  tunnel_id  = cloudflare_zero_trust_tunnel_cloudflared.this.id
}

# Public: the WAF and rate limit of api-protection are in front of it.
resource "cloudflare_dns_record" "api" {
  count = var.api_enabled ? 1 : 0

  zone_id = var.zone_id
  type    = "CNAME"
  name    = var.api_domain
  content = local.tunnel_target
  proxied = true
  ttl     = 1 # automatic, required when proxied
}

# Created after the Access application, so that SSH is never reachable without it.
resource "cloudflare_dns_record" "ssh" {
  zone_id = var.zone_id
  type    = "CNAME"
  name    = var.ssh_domain
  content = local.tunnel_target
  proxied = true
  ttl     = 1

  depends_on = [cloudflare_zero_trust_access_application.ssh]
}

# Access in front of SSH: Cloudflare lets only these identities reach the server's SSH port, which
# then asks for a key as usual.
resource "cloudflare_zero_trust_access_application" "ssh" {
  account_id       = var.account_id
  name             = "${var.name} SSH"
  type             = "self_hosted"
  domain           = var.ssh_domain
  session_duration = "8h"

  policies = [
    { id = cloudflare_zero_trust_access_policy.deploy.id, precedence = 1 },
    { id = cloudflare_zero_trust_access_policy.admin.id, precedence = 2 },
  ]
}

resource "cloudflare_zero_trust_access_policy" "deploy" {
  account_id = var.account_id
  name       = "${var.name} deploys"
  decision   = "non_identity"
  include    = [{ service_token = { token_id = cloudflare_zero_trust_access_service_token.deploy.id } }]
}

resource "cloudflare_zero_trust_access_policy" "admin" {
  account_id = var.account_id
  name       = "${var.name} admins"
  decision   = "allow"
  include    = [for email in var.access_emails : { email = { email = email } }]
}

# Used by GitHub Actions. The default lifetime of one year would make deploys fail one day.
resource "cloudflare_zero_trust_access_service_token" "deploy" {
  account_id = var.account_id
  name       = "${var.name} deploys"
  duration   = "forever"
}

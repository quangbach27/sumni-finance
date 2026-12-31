locals {
  name   = "sumni-finance-prod"
  domain = "deadun.site"

  # Shared here so that neither the backend nor the web depends on the other.
  web_domain = "www.${local.domain}"
  api_domain = "api.${local.domain}"
  web_url    = "https://${local.web_domain}"
  api_url    = "https://${local.api_domain}"

  # Fixed, because the database accepts only this address. Inside the range of the vpc module.
  backend_vpc_address = "10.200.0.10"
}

module "vpc" {
  source = "../../modules/akamai/vpc"

  name = local.name
}

module "database" {
  source = "../../modules/akamai/database"

  name          = local.name
  vpc_id        = module.vpc.id
  subnet_id     = module.vpc.subnet_id
  allowed_cidrs = ["${local.backend_vpc_address}/32"]
}

module "backend" {
  source = "../../modules/akamai/app-backend"

  name                  = local.name
  subnet_id             = module.vpc.subnet_id
  vpc_address           = local.backend_vpc_address
  admin_ssh_public_key  = var.admin_ssh_public_key
  deploy_ssh_public_key = var.deploy_ssh_public_key
  admin_ssh_cidrs       = var.admin_ssh_cidrs
  tunnel_token          = module.cloudflare_tunnel[0].tunnel_token
}

# DNS zone. See "Cloudflare" in the README.
module "cloudflare_zone" {
  source = "../../modules/cloudflare/zone"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  account_id = var.cloudflare_account_id
  domain     = local.domain
}

# WAF and rate limit in front of the API.
module "cloudflare_api_protection" {
  source = "../../modules/cloudflare/api-protection"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  zone_id = module.cloudflare_zone[0].zone_id
  domain  = local.domain
}

# The way in to the backend server, for the API and for SSH.
module "cloudflare_tunnel" {
  source = "../../modules/cloudflare/tunnel"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  name          = "${local.name}-backend"
  account_id    = var.cloudflare_account_id
  zone_id       = module.cloudflare_zone[0].zone_id
  api_domain    = local.api_domain
  api_enabled   = var.api_enabled
  ssh_domain    = "ssh.${local.domain}"
  access_emails = var.access_emails
}

module "r2_object_storage" {
  source = "../../modules/cloudflare/r2-object-storage"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  account_id = var.cloudflare_account_id

  buckets = {
    db-dumps = {
      # daily/ is written by backup-db.sh of the backend server.
      name              = "${local.name}-db-dumps"
      lock_days         = { "daily/" = 30 }
      expire_after_days = { "daily/" = 31 }
    }
  }
}

# The React site. Terraform creates its Worker empty; the Deploy Cloudflare Web workflow fills it.
module "cloudflare_web" {
  source = "../../modules/cloudflare/app-web"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  account_id  = var.cloudflare_account_id
  zone_id     = module.cloudflare_zone[0].zone_id
  root_domain = local.domain
  web_domain  = local.web_domain
  worker_name = "${local.name}-web" # the name in web/wrangler.jsonc
}

# Synthetic Monitoring and the tokens of the module below.
module "grafana_setup" {
  source    = "../../modules/grafana/setup"
  providers = { grafana = grafana.cloud }

  name       = local.name
  stack_slug = var.grafana_stack_slug
}

# Uptime checks, their Slack alerts and the dashboard.
module "grafana_monitoring" {
  source    = "../../modules/grafana/monitoring"
  providers = { grafana = grafana.stack }

  name              = local.name
  web_url           = local.web_url
  api_health_url    = "${local.api_url}/healthz"
  slack_webhook_url = var.slack_webhook_url

  # Reads the list of probes only after the tokens exist, so that one apply is enough.
  depends_on = [module.grafana_setup]
}

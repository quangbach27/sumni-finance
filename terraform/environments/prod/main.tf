locals {
  name   = "sumni-finance-prod"
  domain = "deadun.site"

  # Shared here so that neither the backend nor the web depends on the other.
  web_domain = "www.${local.domain}"
  api_domain = "api.${local.domain}"
  web_url    = "https://${local.web_domain}"
  api_url    = "https://${local.api_domain}"
}

module "vpc" {
  source = "../../modules/do/vpc"
  name   = local.name
}

module "database" {
  source = "../../modules/do/database"

  name          = local.name
  vpc_id        = module.vpc.id
  allowed_cidrs = [module.vpc.ip_range]

  alert_emails      = var.alert_emails
  slack_channel     = var.slack_channel
  slack_webhook_url = var.slack_webhook_url
}

# Off by default. To use it, see "Connecting to the database" in the README.
# module "bastion" {
#   source = "../../modules/do/bastion"
#
#   name              = local.name
#   vpc_id            = module.vpc.id
#   vpc_ip_range      = module.vpc.ip_range
#   ssh_public_key    = var.bastion_ssh_public_key
#   ssh_allowed_cidrs = var.bastion_ssh_allowed_cidrs
# }

module "backend" {
  source = "../../modules/do/app-backend"

  name                 = "${local.name}-backend"
  app_env              = "prod"
  vpc_id               = module.vpc.id
  api_domain           = local.api_domain
  cors_allowed_origins = [local.web_url]
  initial_image_tag    = var.initial_image_tag
  ghcr_credentials     = var.ghcr_credentials
  auth_client_id       = var.auth_client_id
  secret_name          = "${local.name}-backend"
  secrets_token        = var.secrets_token
  loki_url             = var.loki_url
  loki_user            = var.loki_user
  loki_password        = var.loki_password
  client_ip_header     = var.api_through_cloudflare ? "X-Client-IP" : "do-connecting-ip"
  origin_secret        = var.api_through_cloudflare ? var.origin_secret : ""
  alert_emails         = var.alert_emails
  slack_channel        = var.slack_channel
  slack_webhook_url    = var.slack_webhook_url
}

# DNS zone. See "Cloudflare" in the README.
module "cloudflare_zone" {
  source = "../../modules/cloudflare/zone"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  account_id = var.cloudflare_account_id
  domain     = local.domain
}

# WAF, rate limit and Worker in front of the API.
module "cloudflare_api_protection" {
  source = "../../modules/cloudflare/api-protection"
  count  = var.cloudflare_account_id == "" ? 0 : 1

  name               = local.name
  account_id         = var.cloudflare_account_id
  zone_id            = module.cloudflare_zone[0].zone_id
  domain             = local.domain
  api_origin_host    = module.backend.default_hostname
  origin_secret      = var.origin_secret
  api_through_worker = var.api_through_cloudflare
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

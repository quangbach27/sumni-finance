locals {
  name   = "sumni-finance-prod"
  domain = "deadun.site"

  # Shared here so that neither the backend nor the web depends on the other.
  web_domain = "www.${local.domain}"
  api_domain = "api.${local.domain}"
  web_url    = "https://${local.web_domain}"
  api_url    = "https://${local.api_domain}"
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

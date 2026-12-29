# The cloudflare module was split into zone and api-protection. These keep the live resources instead
# of recreating them. Delete this file once it has been applied.

moved {
  from = module.cloudflare[0].cloudflare_zone.this
  to   = module.cloudflare_zone[0].cloudflare_zone.this
}

moved {
  from = module.cloudflare[0].cloudflare_zone_setting.this
  to   = module.cloudflare_zone[0].cloudflare_zone_setting.this
}

moved {
  from = module.cloudflare[0].cloudflare_workers_script.api_proxy
  to   = module.cloudflare_api_protection[0].cloudflare_workers_script.api_proxy
}

moved {
  from = module.cloudflare[0].cloudflare_workers_script_subdomain.api_proxy
  to   = module.cloudflare_api_protection[0].cloudflare_workers_script_subdomain.api_proxy
}

moved {
  from = module.cloudflare[0].cloudflare_workers_custom_domain.api
  to   = module.cloudflare_api_protection[0].cloudflare_workers_custom_domain.api
}

moved {
  from = module.cloudflare[0].cloudflare_ruleset.firewall
  to   = module.cloudflare_api_protection[0].cloudflare_ruleset.firewall
}

moved {
  from = module.cloudflare[0].cloudflare_ruleset.rate_limit
  to   = module.cloudflare_api_protection[0].cloudflare_ruleset.rate_limit
}

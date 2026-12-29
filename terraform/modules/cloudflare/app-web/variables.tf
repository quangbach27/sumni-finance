variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone of root_domain."
  type        = string
}

variable "root_domain" {
  description = "Bare domain, redirected to web_domain (e.g. deadun.site)."
  type        = string
}

variable "web_domain" {
  description = "Hostname of the React site (e.g. www.deadun.site)."
  type        = string
}

variable "worker_name" {
  description = "Worker that serves the site. Must equal the name in web/wrangler.jsonc."
  type        = string
}

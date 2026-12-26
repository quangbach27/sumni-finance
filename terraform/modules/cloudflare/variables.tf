variable "name" {
  description = "Prefix of the Worker name."
  type        = string
}

variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "domain" {
  description = "Bare domain, e.g. deadun.site."
  type        = string
}

variable "cname_targets" {
  description = "Hostname each subdomain points at, by subdomain. Not the API: see api_origin_host."
  type        = map(string)
}

variable "api_subdomain" {
  type    = string
  default = "api"
}

variable "api_origin_host" {
  description = "Default hostname of the backend app (<app>.ondigitalocean.app)."
  type        = string
}

variable "origin_secret" {
  description = "Sent to the backend in X-Origin-Secret. Must equal the backend's ORIGIN_SECRET."
  type        = string
  sensitive   = true

  validation {
    condition     = can(regex("^[A-Za-z0-9_-]{32,}$", var.origin_secret))
    error_message = "Use at least 32 letters, digits, dashes or underscores, e.g. from: openssl rand -hex 32."
  }
}

variable "api_through_worker" {
  description = "false: the API domain points straight at App Platform. true: it goes through the WAF, the rate limit and the Worker."
  type        = bool
  default     = false
}

variable "api_requests_per_10s" {
  description = "API requests allowed per client IP every 10 seconds."
  type        = number
  default     = 100
}

# https://docs.digitalocean.com/products/app-platform/how-to/add-ip-address/
variable "apex_ipv4" {
  description = "App Platform's static IPv4 addresses, for the bare domain."
  type        = list(string)
  default     = ["162.159.140.98", "172.66.0.96"]
}

variable "apex_ipv6" {
  description = "App Platform's static IPv6 addresses, for the bare domain."
  type        = list(string)
  default     = ["2606:4700:7::60", "2a06:98c1:58::60"]
}

variable "ttl" {
  type    = number
  default = 1800
}

variable "extra_records" {
  description = "Other records of the domain (email MX, TXT, ...), by any unique key. Names are full (mail.deadun.site), without a final dot."
  type = map(object({
    type     = string
    name     = string
    content  = string
    priority = optional(number)
  }))
  default = {}
}

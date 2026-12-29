variable "name" {
  description = "Prefix of the Worker name."
  type        = string
}

variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone of domain."
  type        = string
}

variable "domain" {
  description = "Bare domain, e.g. deadun.site."
  type        = string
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

variable "ttl" {
  type    = number
  default = 1800
}

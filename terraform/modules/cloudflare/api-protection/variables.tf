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

variable "api_requests_per_10s" {
  description = "API requests allowed per client IP every 10 seconds."
  type        = number
  default     = 100
}

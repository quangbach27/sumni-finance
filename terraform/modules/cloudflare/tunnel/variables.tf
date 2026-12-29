variable "name" {
  description = "Name of the tunnel, and prefix of the Access resources."
  type        = string
}

variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "zone_id" {
  description = "Cloudflare zone of the domains."
  type        = string
}

variable "api_domain" {
  description = "Hostname of the API (e.g. api.deadun.site)."
  type        = string
}

variable "api_enabled" {
  description = "Create the DNS record of the API. false: the API has no address."
  type        = bool
  default     = false
}

variable "api_port" {
  description = "Port of the backend on the server."
  type        = number
  default     = 4000
}

variable "ssh_domain" {
  description = "Hostname for SSH through the tunnel (e.g. ssh.deadun.site)."
  type        = string
}

variable "access_emails" {
  description = "People allowed to reach SSH. They sign in with a one-time PIN sent by email."
  type        = list(string)

  validation {
    condition     = length(var.access_emails) > 0
    error_message = "Set at least one address, or nobody can reach the server once its SSH port is closed."
  }
}

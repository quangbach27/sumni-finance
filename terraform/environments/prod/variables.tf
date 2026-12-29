variable "admin_ssh_public_key" {
  description = "Your SSH public key, for the admin user of the backend server."
  type        = string
}

variable "deploy_ssh_public_key" {
  description = "SSH public key of GitHub Actions. Use a separate key pair."
  type        = string
}

variable "admin_ssh_cidrs" {
  description = "Addresses allowed to SSH directly to the backend server, for emergencies. Empty: only through the tunnel."
  type        = list(string)
  default     = []
}

variable "access_emails" {
  description = "People allowed to SSH through the tunnel."
  type        = list(string)
}

variable "api_enabled" {
  description = "Create the DNS record of the API. false takes the API offline."
  type        = bool
  default     = true
}

variable "cloudflare_account_id" {
  description = "Cloudflare account id."
  type        = string

  validation {
    condition     = var.cloudflare_account_id != ""
    error_message = "Required: without it, Terraform would destroy the zone, the web app and the tunnel."
  }
}

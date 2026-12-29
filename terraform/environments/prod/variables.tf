variable "initial_image_tag" {
  description = "Published commit SHA of the backend image, used only to create the backend app."
  type        = string
}

variable "auth_client_id" {
  description = "WorkOS client id (public)."
  type        = string
}

variable "bastion_ssh_public_key" {
  description = "Content of your SSH .pub file."
  type        = string
}

variable "bastion_ssh_allowed_cidrs" {
  description = "Addresses allowed to SSH to the bastion, e.g. [\"203.0.113.7/32\"]."
  type        = list(string)
}

variable "alert_emails" {
  description = "Addresses that receive the app alerts. They must be members of the DigitalOcean team."
  type        = list(string)
}

variable "slack_channel" {
  description = "Slack channel that receives the app alerts, e.g. #alerts. Must be the webhook's own channel."
  type        = string
}

variable "cloudflare_account_id" {
  description = "Cloudflare account id. Empty: no DNS zone, API protection or web app is created."
  type        = string
  default     = ""
}

variable "api_through_cloudflare" {
  description = "Send the API through the Cloudflare Worker. Set it only once the Cloudflare zone is active."
  type        = bool
  default     = false

  validation {
    condition     = !var.api_through_cloudflare || var.cloudflare_account_id != ""
    error_message = "api_through_cloudflare needs cloudflare_account_id."
  }
}

# Secrets: pass these as TF_VAR_<name> in the environment.

variable "ghcr_credentials" {
  description = "<username>:<token> able to pull the image (classic PAT, read:packages only)."
  type        = string
  sensitive   = true
}

variable "secrets_token" {
  description = "DigitalOcean API token with only the secret:read scope."
  type        = string
  sensitive   = true
}

variable "slack_webhook_url" {
  description = "Slack incoming webhook URL for the app alerts."
  type        = string
  sensitive   = true
}

variable "loki_url" {
  description = "Loki push URL that receives the backend logs: https://<host>/loki/api/v1/push."
  type        = string
  sensitive   = true
}

variable "loki_user" {
  description = "Loki basic auth user (Grafana Cloud: the numeric Loki user id)."
  type        = string
  sensitive   = true
}

variable "loki_password" {
  description = "Loki basic auth password (Grafana Cloud: an access policy token with only logs:write)."
  type        = string
  sensitive   = true
}

variable "origin_secret" {
  description = "Shared by the Cloudflare Worker and the backend (ORIGIN_SECRET). Needed once cloudflare_account_id is set."
  type        = string
  sensitive   = true
  default     = ""
}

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

# Pass these three as TF_VAR_ghcr_credentials, TF_VAR_secrets_token and TF_VAR_slack_webhook_url.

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

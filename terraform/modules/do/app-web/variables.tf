variable "name" {
  description = "App name, unique in the DigitalOcean account."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{0,30}[a-z0-9]$", var.name))
    error_message = "Use 2-32 lowercase letters, digits or dashes, starting with a letter and not ending with a dash."
  }
}

variable "region" {
  description = "App Platform region slug. It has no datacenter number: sgp, not sgp1."
  type        = string
  default     = "sgp"
}

# Domains

variable "root_domain" {
  description = "Bare domain, redirected to web_domain (e.g. deadun.site)."
  type        = string
}

variable "web_domain" {
  description = "Hostname of the React site (e.g. www.deadun.site)."
  type        = string
}

# Build

variable "api_url" {
  description = "Base URL of the backend, built into the site (e.g. https://api.deadun.site)."
  type        = string
}

variable "auth_client_id" {
  description = "WorkOS client id (public). Must equal the AUTH_CLIENT_ID variable of the GitHub environment."
  type        = string

  validation {
    condition     = startswith(var.auth_client_id, "client_")
    error_message = "A WorkOS client id starts with client_."
  }
}

variable "github_repo" {
  description = "owner/repo. The DigitalOcean GitHub app must have access to it."
  type        = string
  default     = "quangbach27/sumni-finance"
}

variable "github_branch" {
  description = "Branch the React site is built from, used only to create the app."
  type        = string
  default     = "develop"
}

# Alerts

variable "alert_emails" {
  description = "Addresses that receive the alerts. They must be members of the DigitalOcean team."
  type        = list(string)

  validation {
    condition     = length(var.alert_emails) > 0
    error_message = "Set at least one address, so alerts still arrive if the Slack webhook breaks."
  }
}

variable "slack_channel" {
  description = "Slack channel that receives the alerts, e.g. #alerts. Must be the webhook's own channel."
  type        = string
}

variable "slack_webhook_url" {
  description = "Slack incoming webhook URL."
  type        = string
  sensitive   = true

  validation {
    condition     = startswith(var.slack_webhook_url, "https://hooks.slack.com/")
    error_message = "A Slack webhook URL starts with https://hooks.slack.com/."
  }
}

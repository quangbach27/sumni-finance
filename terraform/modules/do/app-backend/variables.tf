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

variable "app_env" {
  type    = string
  default = "dev"
}

variable "api_domain" {
  description = "Hostname of the backend (e.g. api.deadun.site)."
  type        = string
}

variable "cors_allowed_origins" {
  description = "Origins allowed to call the API (e.g. [\"https://www.deadun.site\"])."
  type        = list(string)
}

# Backend

variable "image_registry" {
  description = "Owner of the GHCR package."
  type        = string
  default     = "quangbach27"
}

variable "image_repository" {
  description = "GHCR package name, without the owner."
  type        = string
  default     = "sumni-finance/backend"
}

variable "initial_image_tag" {
  description = "Commit SHA of the image used to create the app. Ignored afterwards: the Deploy DO Backend workflow sets the tag."
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{40}$", var.initial_image_tag))
    error_message = "Use the full 40-character commit SHA of a published image."
  }
}

variable "ghcr_credentials" {
  description = "<username>:<token> able to pull the image (classic PAT, read:packages only)."
  type        = string
  sensitive   = true
}

variable "backend_port" {
  type    = number
  default = 4000
}

variable "instance_size" {
  type    = string
  default = "apps-s-1vcpu-0.5gb"
}

variable "instance_count" {
  description = "Each instance opens up to 10 DB connections: check the database size before raising it."
  type        = number
  default     = 1
}

variable "secret_name" {
  description = "DigitalOcean Secrets Manager secret holding DB_* and AUTH_SECRET_KEY. Created outside Terraform."
  type        = string
}

variable "secret_region" {
  type    = string
  default = "sgp1"
}

variable "secrets_token" {
  description = "DigitalOcean API token with only the secret:read scope."
  type        = string
  sensitive   = true
}

variable "auth_client_id" {
  description = "WorkOS client id (public). Must equal the AUTH_CLIENT_ID variable of the GitHub environment."
  type        = string

  validation {
    condition     = startswith(var.auth_client_id, "client_")
    error_message = "A WorkOS client id starts with client_."
  }
}

# Abuse protection

variable "rate_limit_per_second" {
  description = "Sustained requests per second allowed per client IP, counted per instance. 0 turns rate limiting off."
  type        = number
  default     = 20
}

variable "rate_limit_burst" {
  description = "Requests a client IP can send at once."
  type        = number
  default     = 60
}

variable "client_ip_header" {
  description = "Header holding the client IP. App Platform sets do-connecting-ip."
  type        = string
  default     = "do-connecting-ip"
}

variable "origin_secret" {
  description = "Secret the proxy in front of the API sends in X-Origin-Secret. Empty turns the check off."
  type        = string
  sensitive   = true
  default     = ""
}

# Logs

variable "loki_url" {
  description = "Loki push URL that receives the backend logs: https://<host>/loki/api/v1/push."
  type        = string
  sensitive   = true

  validation {
    condition     = can(regex("^https://.+/loki/api/v1/push$", var.loki_url))
    error_message = "Use the full push URL: https://<host>/loki/api/v1/push."
  }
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

# Network

variable "vpc_id" {
  description = "VPC the backend joins, in the app's datacenter (app region sgp = sgp1)."
  type        = string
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

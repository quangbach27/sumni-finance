variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  description = "Datacenter slug. Keep it in the same area as the app (app region sgp = sgp1)."
  type        = string
  default     = "sgp1"
}

variable "engine_version" {
  type    = string
  default = "18"
}

# The smallest size allows 22 connections. The backend opens up to 10 per instance, and twice that
# during a rolling deploy.
variable "size" {
  type    = string
  default = "db-s-1vcpu-1gb"
}

variable "node_count" {
  type    = number
  default = 1
}

variable "db_name" {
  type    = string
  default = "sumni_finance"
}

variable "vpc_id" {
  description = "VPC of the cluster, in the same region."
  type        = string
}

variable "allowed_cidrs" {
  description = "Private ranges allowed to connect: the VPC's range."
  type        = list(string)

  # Without any rule, DigitalOcean accepts connections from everywhere.
  validation {
    condition = length(var.allowed_cidrs) > 0 && alltrue([
      for c in var.allowed_cidrs : can(cidrhost(c, 0)) && !endswith(c, "/0")
    ])
    error_message = "Give at least one CIDR, and never /0: the database must stay private."
  }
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

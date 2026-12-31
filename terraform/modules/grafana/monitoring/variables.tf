variable "name" {
  type = string
}

variable "web_url" {
  description = "Page opened by the browser check."
  type        = string
}

variable "api_health_url" {
  description = "URL that answers 200 while the API runs."
  type        = string
}

variable "slack_webhook_url" {
  description = "Slack webhook that receives the alerts."
  type        = string
  sensitive   = true
}

variable "probe" {
  description = "Public location that runs the checks. Only one: each location counts as separate runs in the free plan."
  type        = string
  default     = "Singapore"
}

variable "prometheus_uid" {
  description = "Prometheus data source that Grafana Cloud creates in every stack."
  type        = string
  default     = "grafanacloud-prom"
}

variable "loki_uid" {
  description = "Loki data source that Grafana Cloud creates in every stack."
  type        = string
  default     = "grafanacloud-logs"
}

variable "name" {
  type = string
}

variable "stack_slug" {
  description = "Slug of the existing Grafana Cloud stack: <slug>.grafana.net."
  type        = string
}

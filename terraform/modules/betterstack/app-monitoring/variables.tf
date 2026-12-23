variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "error_rate_threshold" {
  description = "Share of requests failing with a 5xx that triggers the alert, e.g. 0.05 for 5%."
  type        = number
  default     = 0.05

  validation {
    condition     = var.error_rate_threshold > 0 && var.error_rate_threshold < 1
    error_message = "Use a share between 0 and 1, e.g. 0.05 for 5%."
  }
}

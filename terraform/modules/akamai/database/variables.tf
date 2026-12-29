variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  description = "The same region as the VPC."
  type        = string
  default     = "sg-sin-2"
}

variable "engine_version" {
  type    = string
  default = "18"
}

variable "type" {
  description = "Plan of each node. g6-standard-1 is shared CPU, 2 GB."
  type        = string
  default     = "g6-standard-1"
}

variable "node_count" {
  type    = number
  default = 1
}

variable "vpc_id" {
  type = string
}

variable "subnet_id" {
  type = string
}

variable "allowed_cidrs" {
  description = "Private addresses allowed to connect, in CIDR form (a single address ends with /32)."
  type        = list(string)

  validation {
    condition = length(var.allowed_cidrs) > 0 && alltrue([
      for c in var.allowed_cidrs : can(cidrhost(c, 0)) && !endswith(c, "/0")
    ])
    error_message = "Give at least one CIDR, and never /0: the database must stay private."
  }
}

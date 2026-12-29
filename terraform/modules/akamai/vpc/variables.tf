variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  type    = string
  default = "sg-sin-2"
}

variable "ip_range" {
  description = "Private range of the subnet. Changing it recreates the subnet."
  type        = string
  default     = "10.200.0.0/24"
}

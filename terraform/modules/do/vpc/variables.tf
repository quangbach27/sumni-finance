variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  description = "Datacenter slug. App Platform only joins a VPC in its own datacenter (app region sgp = sgp1)."
  type        = string
  default     = "sgp1"
}

variable "ip_range" {
  description = "Private range, /16 to /24. Must not overlap another VPC of the account. Changing it recreates the VPC."
  type        = string
  default     = "10.100.0.0/20"
}

variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  description = "Datacenter slug, the same as the VPC's."
  type        = string
  default     = "sgp1"
}

variable "size" {
  type    = string
  default = "s-1vcpu-512mb-10gb"
}

variable "image" {
  type    = string
  default = "ubuntu-24-04-x64"
}

variable "vpc_id" {
  type = string
}

variable "vpc_ip_range" {
  description = "Range the bastion may open connections to."
  type        = string
}

variable "ssh_user" {
  description = "Login user, without sudo."
  type        = string
  default     = "bastion"
}

variable "ssh_public_key" {
  description = "Public key allowed to log in (the content of the .pub file)."
  type        = string

  validation {
    condition     = can(regex("^(ssh|ecdsa|sk)-[^ ]+ [A-Za-z0-9+/=]+", var.ssh_public_key))
    error_message = "Use the content of an OpenSSH .pub file, e.g. ssh-ed25519 AAAA..."
  }
}

variable "ssh_allowed_cidrs" {
  description = "Addresses allowed to SSH, in CIDR form (a single address ends with /32)."
  type        = list(string)

  validation {
    condition = length(var.ssh_allowed_cidrs) > 0 && alltrue([
      for c in var.ssh_allowed_cidrs : can(cidrhost(c, 0)) && !endswith(c, "/0")
    ])
    error_message = "Give at least one CIDR such as 203.0.113.7/32. Opening SSH to every address is not allowed."
  }
}

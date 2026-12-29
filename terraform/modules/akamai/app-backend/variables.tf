variable "name" {
  description = "Name prefix for resources."
  type        = string
}

variable "region" {
  description = "The same region as the VPC."
  type        = string
  default     = "sg-sin-2"
}

variable "type" {
  description = "Plan of the server. g6-nanode-1 is shared CPU, 1 GB."
  type        = string
  default     = "g6-nanode-1"
}

variable "image" {
  description = "cloud-init.yaml.tftpl adds Docker's packages for Ubuntu 24.04 (noble)."
  type        = string
  default     = "linode/ubuntu24.04"
}

variable "swap_size" {
  description = "Swap in MB, so that a backup next to the running containers does not exhaust 1 GB."
  type        = number
  default     = 1024
}

variable "subnet_id" {
  description = "VPC subnet of the server."
  type        = string
}

variable "vpc_address" {
  description = "Fixed address in the subnet. The database accepts only this one."
  type        = string
}

variable "admin_user" {
  description = "Login user, with sudo."
  type        = string
  default     = "ops"
}

variable "admin_ssh_public_key" {
  description = "Public key of admin_user (the content of the .pub file)."
  type        = string

  validation {
    condition     = can(regex("^(ssh|ecdsa|sk)-[^ ]+ [A-Za-z0-9+/=]+", var.admin_ssh_public_key))
    error_message = "Use the content of an OpenSSH .pub file, e.g. ssh-ed25519 AAAA..."
  }
}

variable "deploy_ssh_public_key" {
  description = "Public key of GitHub Actions. It can only deploy the backend and rotate the server's keys."
  type        = string

  validation {
    condition     = can(regex("^(ssh|ecdsa|sk)-[^ ]+ [A-Za-z0-9+/=]+", var.deploy_ssh_public_key))
    error_message = "Use the content of an OpenSSH .pub file, e.g. ssh-ed25519 AAAA..."
  }
}

variable "admin_ssh_cidrs" {
  description = "Addresses allowed to SSH to the public address, in CIDR form. Empty: none, SSH only through the tunnel."
  type        = list(string)
  default     = []

  validation {
    condition = alltrue([
      for c in var.admin_ssh_cidrs : can(cidrhost(c, 0)) && !endswith(c, "/0")
    ])
    error_message = "Use CIDRs such as 203.0.113.7/32. Opening SSH to every address is not allowed."
  }
}

variable "tunnel_token" {
  description = "Token cloudflared connects with. Only used on the first start of the server."
  type        = string
  sensitive   = true
}

variable "domain" {
  description = "Bare domain, e.g. deadun.site."
  type        = string
}

variable "cname_targets" {
  description = "Default hostname of the app (<app>.ondigitalocean.app) each subdomain points at, by subdomain."
  type        = map(string)
}

# https://docs.digitalocean.com/products/app-platform/how-to/add-ip-address/
variable "apex_ipv4" {
  description = "App Platform's static IPv4 addresses, for the bare domain."
  type        = list(string)
  default     = ["162.159.140.98", "172.66.0.96"]
}

variable "apex_ipv6" {
  description = "App Platform's static IPv6 addresses, for the bare domain."
  type        = list(string)
  default     = ["2606:4700:7::60", "2a06:98c1:58::60"]
}

variable "ttl" {
  type    = number
  default = 1800
}

variable "extra_records" {
  description = "Other records of the domain (email MX, TXT, ...), by any unique key. Hostname values end with a dot."
  type = map(object({
    type     = string
    name     = string
    value    = string
    priority = optional(number)
  }))
  default = {}
}

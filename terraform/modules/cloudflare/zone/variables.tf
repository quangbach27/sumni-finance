variable "account_id" {
  description = "Cloudflare account id."
  type        = string
}

variable "domain" {
  description = "Bare domain, e.g. deadun.site."
  type        = string
}

variable "ttl" {
  type    = number
  default = 1800
}

variable "extra_records" {
  description = "Other records of the domain (email MX, TXT, ...), by any unique key. Names are full (mail.deadun.site), without a final dot."
  type = map(object({
    type     = string
    name     = string
    content  = string
    priority = optional(number)
  }))
  default = {}
}

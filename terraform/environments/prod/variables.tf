variable "cloudflare_account_id" {
  description = "Cloudflare account id. Empty: no DNS zone, API protection or web app is created."
  type        = string
  default     = ""
}

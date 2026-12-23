output "app_id" {
  description = "DO_WEB_APP_ID variable of the GitHub environment."
  value       = digitalocean_app.this.id
}

output "web_url" {
  value = "https://${var.web_domain}"
}

output "default_hostname" {
  description = "<app>.ondigitalocean.app, the CNAME target of the web domain."
  value       = trimsuffix(trimprefix(digitalocean_app.this.default_ingress, "https://"), "/")
}

output "app_id" {
  description = "DO_BACKEND_APP_ID variable of the GitHub environment."
  value       = digitalocean_app.this.id
}

output "api_url" {
  description = "API_URL variable of the GitHub environment."
  value       = "https://${var.api_domain}"
}

output "default_hostname" {
  description = "<app>.ondigitalocean.app, the CNAME target of the API domain."
  value       = trimsuffix(trimprefix(digitalocean_app.this.default_ingress, "https://"), "/")
}

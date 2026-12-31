output "web_url" {
  value = local.web_url
}

output "api_url" {
  value = local.api_url
}

output "cloudflare_nameservers" {
  value = one(module.cloudflare_zone[*].nameservers)
}

# Backend server

output "backend_public_ip" {
  value = module.backend.public_ip
}

output "backend_admin_user" {
  value = module.backend.admin_user
}

output "tunnel_token" {
  value     = one(module.cloudflare_tunnel[*].tunnel_token)
  sensitive = true
}

# Database. The backend's values go to the GitHub environment (see "Secrets" in the README).

output "db_host" {
  value = module.database.host
}

output "db_port" {
  value = module.database.port
}

output "db_username" {
  value     = module.database.username
  sensitive = true
}

output "db_password" {
  value     = module.database.password
  sensitive = true
}

# GitHub Actions

output "access_client_id" {
  value = one(module.cloudflare_tunnel[*].deploy_client_id)
}

output "access_client_secret" {
  value     = one(module.cloudflare_tunnel[*].deploy_client_secret)
  sensitive = true
}

# Monitoring

output "grafana_dashboard_url" {
  value = module.grafana_monitoring.dashboard_url
}

# Object storage

output "r2_endpoint" {
  value = one(module.r2_object_storage[*].endpoint)
}

output "r2_buckets" {
  value     = one(module.r2_object_storage[*].buckets)
  sensitive = true
}

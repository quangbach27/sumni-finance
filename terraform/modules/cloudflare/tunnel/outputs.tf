output "tunnel_token" {
  description = "TUNNEL_TOKEN of cloudflared on the server."
  value       = data.cloudflare_zero_trust_tunnel_cloudflared_token.this.token
  sensitive   = true
}

output "deploy_client_id" {
  description = "Id of the service token GitHub Actions connects with."
  value       = cloudflare_zero_trust_access_service_token.deploy.client_id
}

output "deploy_client_secret" {
  value     = cloudflare_zero_trust_access_service_token.deploy.client_secret
  sensitive = true
}

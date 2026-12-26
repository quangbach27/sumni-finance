output "nameservers" {
  description = "Set these at the registrar."
  value       = cloudflare_zone.this.name_servers
}

output "worker_name" {
  description = "Test address before the cutover: https://<worker_name>.<account subdomain>.workers.dev."
  value       = cloudflare_workers_script.api_proxy.script_name
}

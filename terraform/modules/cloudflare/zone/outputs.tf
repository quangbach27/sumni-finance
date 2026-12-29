output "zone_id" {
  value = cloudflare_zone.this.id
}

output "nameservers" {
  description = "Set these at the registrar."
  value       = cloudflare_zone.this.name_servers
}

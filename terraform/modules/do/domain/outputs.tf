output "domain" {
  value = digitalocean_domain.this.name
}

output "nameservers" {
  description = "Set these at the registrar."
  value       = ["ns1.digitalocean.com", "ns2.digitalocean.com", "ns3.digitalocean.com"]
}

output "fqdns" {
  description = "Hostnames that point at the apps."
  value       = concat([var.domain], [for r in digitalocean_record.cname : r.fqdn])
}

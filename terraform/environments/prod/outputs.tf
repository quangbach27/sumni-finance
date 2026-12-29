output "web_url" {
  value = local.web_url
}

output "api_url" {
  value = local.api_url
}

output "cloudflare_nameservers" {
  value = one(module.cloudflare_zone[*].nameservers)
}

output "backend_app_id" {
  value = module.backend.app_id
}

output "web_app_id" {
  value = module.web.app_id
}

output "web_url" {
  value = module.web.web_url
}

output "api_url" {
  value = module.backend.api_url
}

output "nameservers" {
  value = module.domain.nameservers
}

output "cloudflare_nameservers" {
  value = one(module.cloudflare[*].nameservers)
}

output "cloudflare_worker_name" {
  value = one(module.cloudflare[*].worker_name)
}

output "db_cluster_id" {
  value = module.database.cluster_id
}

output "db_private_host" {
  value = module.database.private_host
}

output "db_port" {
  value = module.database.port
}

output "db_name" {
  value = module.database.db_name
}

output "db_username" {
  value = module.database.username
}

# Uncomment together with module.bastion.
# output "bastion_ip" {
#   value = module.bastion.public_ip
# }

# output "bastion_user" {
#   value = module.bastion.ssh_user
# }

output "host" {
  value = linode_database_postgresql_v2.this.host_primary
}

output "port" {
  value = linode_database_postgresql_v2.this.port
}

output "username" {
  description = "Admin user. The backend uses it because its startup migrations create schemas."
  value       = linode_database_postgresql_v2.this.root_username
  sensitive   = true
}

output "password" {
  value     = linode_database_postgresql_v2.this.root_password
  sensitive = true
}

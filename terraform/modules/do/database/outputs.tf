output "cluster_id" {
  value = digitalocean_database_cluster.this.id
}

output "private_host" {
  description = "DB_HOST in the app secret. Resolves to an address of the VPC."
  value       = digitalocean_database_cluster.this.private_host
}

output "port" {
  description = "DB_PORT in the app secret."
  value       = digitalocean_database_cluster.this.port
}

output "db_name" {
  description = "DB_NAME in the app secret."
  value       = digitalocean_database_db.app.name
}

output "username" {
  description = "DB_USERNAME in the app secret. The admin user, because the startup migrations create schemas."
  value       = digitalocean_database_cluster.this.user
}

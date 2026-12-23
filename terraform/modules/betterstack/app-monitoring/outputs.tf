output "source_token" {
  description = "Token the app's log forwarding sends with."
  value       = betterstack_source.this.token
  sensitive   = true
}

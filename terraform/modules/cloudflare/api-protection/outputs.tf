output "worker_name" {
  description = "Test address before the cutover: https://<worker_name>.<account subdomain>.workers.dev."
  value       = cloudflare_workers_script.api_proxy.script_name
}

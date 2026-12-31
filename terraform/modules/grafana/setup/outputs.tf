output "url" {
  value = data.grafana_cloud_stack.this.url
}

output "service_account_token" {
  value     = grafana_cloud_stack_service_account_token.terraform.key
  sensitive = true
}

output "sm_url" {
  value = grafana_synthetic_monitoring_installation.this.stack_sm_api_url
}

output "sm_access_token" {
  value     = grafana_synthetic_monitoring_installation.this.sm_access_token
  sensitive = true
}

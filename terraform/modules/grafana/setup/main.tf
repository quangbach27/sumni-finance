# Turns on Synthetic Monitoring in the Grafana Cloud stack, and creates the tokens that the
# monitoring module needs. The stack itself is not managed here.
data "grafana_cloud_stack" "this" {
  slug = var.stack_slug
}

# Synthetic Monitoring publishes the results of the checks with this token.
resource "grafana_cloud_access_policy" "synthetic_monitoring" {
  name   = "${var.name}-synthetic-monitoring"
  region = data.grafana_cloud_stack.this.region_slug
  scopes = ["metrics:write", "logs:write", "traces:write", "stacks:read"]

  realm {
    type       = "stack"
    identifier = data.grafana_cloud_stack.this.id
  }
}

resource "grafana_cloud_access_policy_token" "synthetic_monitoring" {
  name             = "${var.name}-synthetic-monitoring"
  region           = data.grafana_cloud_stack.this.region_slug
  access_policy_id = grafana_cloud_access_policy.synthetic_monitoring.policy_id
}

resource "grafana_synthetic_monitoring_installation" "this" {
  stack_id              = data.grafana_cloud_stack.this.id
  metrics_publisher_key = grafana_cloud_access_policy_token.synthetic_monitoring.token
}

# For the dashboard and the alerts. Only an admin can provision contact points.
resource "grafana_cloud_stack_service_account" "terraform" {
  stack_slug = data.grafana_cloud_stack.this.slug
  name       = "${var.name}-terraform"
  role       = "Admin"
}

resource "grafana_cloud_stack_service_account_token" "terraform" {
  stack_slug         = data.grafana_cloud_stack.this.slug
  name               = "${var.name}-terraform"
  service_account_id = grafana_cloud_stack_service_account.terraform.id
}

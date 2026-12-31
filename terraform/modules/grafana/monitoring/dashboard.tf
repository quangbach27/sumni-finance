resource "grafana_dashboard" "this" {
  folder = grafana_folder.this.uid

  config_json = templatefile("${path.module}/files/dashboard.json", {
    uid            = var.name
    folder_uid     = grafana_folder.this.uid
    website_job    = local.website_job
    api_job        = local.api_job
    prometheus_uid = var.prometheus_uid
    loki_uid       = var.loki_uid
  })
}

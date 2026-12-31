# The free plan of Grafana Cloud allows 10,000 browser and 100,000 API runs a month. Per location, a
# check runs 44,640 times in 31 days when it runs every minute, and 8,928 times every 5 minutes.
locals {
  website_job = "${var.name}-website"
  api_job     = "${var.name}-api"
}

data "grafana_synthetic_monitoring_probes" "this" {}

resource "grafana_synthetic_monitoring_check" "website" {
  job       = local.website_job
  target    = var.web_url
  probes    = [data.grafana_synthetic_monitoring_probes.this.probes[var.probe]]
  frequency = 5 * 60 * 1000 # ms. More often exceeds the free plan
  timeout   = 60 * 1000
  labels    = { env = "prod" }

  settings {
    browser {
      script = templatefile("${path.module}/files/website-check.js", { url = var.web_url })
    }
  }
}

resource "grafana_synthetic_monitoring_check" "api" {
  job       = local.api_job
  target    = var.api_health_url
  probes    = [data.grafana_synthetic_monitoring_probes.this.probes[var.probe]]
  frequency = 60 * 1000 # ms
  timeout   = 10 * 1000
  labels    = { env = "prod" }

  settings {
    http {
      method              = "GET"
      ip_version          = "V4"
      valid_status_codes  = [200]
      fail_if_not_ssl     = true
      no_follow_redirects = true
    }
  }
}

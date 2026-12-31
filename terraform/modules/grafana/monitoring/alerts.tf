resource "grafana_folder" "this" {
  title = "Sumni Finance Prod"
}

resource "grafana_contact_point" "slack" {
  name = "${var.name}-slack"

  slack {
    url   = var.slack_webhook_url
    title = "{{ if eq .Status \"firing\" }}:x:{{ else }}:white_check_mark:{{ end }} {{ or .CommonLabels.rulename .CommonLabels.alertname }} [{{ .Status }}]"
    text  = "{{ range .Alerts }}{{ .Annotations.summary }}\n{{ if .DashboardURL }}<{{ .DashboardURL }}|Dashboard>{{ end }}\n{{ end }}"
  }
}

locals {
  # The window must hold several runs of the check: 3 for each.
  alerts = {
    api = {
      title  = "API down"
      job    = local.api_job
      target = var.api_health_url
      window = 3
    }
    website = {
      title  = "Website down"
      job    = local.website_job
      target = var.web_url
      window = 15
    }
  }
}

resource "grafana_rule_group" "uptime" {
  name             = "uptime"
  folder_uid       = grafana_folder.this.uid
  interval_seconds = 60

  dynamic "rule" {
    for_each = local.alerts

    content {
      name           = rule.value.title
      condition      = "B"
      for            = "0s"     # the window already covers the waiting time
      no_data_state  = "NoData" # also notifies: the check itself has stopped
      exec_err_state = "Error"

      annotations = {
        summary          = "${rule.value.target}: {{ if $values }}{{ humanizePercentage $values.A.Value }} of the checks failed{{ else }}no check results{{ end }} in the last ${rule.value.window} minutes."
        __dashboardUid__ = grafana_dashboard.this.uid
        __panelId__      = "2"
      }

      labels = {
        env = "prod"
      }

      # Share of failed runs, 0 to 1. Sums, because changing a check starts a new series.
      data {
        ref_id         = "A"
        datasource_uid = var.prometheus_uid

        relative_time_range {
          from = rule.value.window * 60
          to   = 0
        }

        model = jsonencode({
          refId   = "A"
          instant = true
          range   = false
          expr = format(
            "1 - sum(sum_over_time(probe_success{job=\"%[1]s\"}[%[2]dm])) / sum(count_over_time(probe_success{job=\"%[1]s\"}[%[2]dm]))",
            rule.value.job, rule.value.window
          )
        })
      }

      data {
        ref_id         = "B"
        datasource_uid = "__expr__"

        relative_time_range {
          from = 0
          to   = 0
        }

        model = jsonencode({
          refId      = "B"
          type       = "math"
          expression = "$A >= 0.8"
        })
      }

      # Straight to Slack, so the notification policy of the stack stays as it is.
      notification_settings {
        contact_point = grafana_contact_point.slack.name
      }
    }
  }
}

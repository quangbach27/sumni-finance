# The React site, built by App Platform from the GitHub repo. It does not deploy on push: use the
# "Deploy DO Web" workflow.
resource "digitalocean_app" "this" {
  spec {
    name   = var.name
    region = var.region

    # `zone` is left unset: the records are managed by the domain module.
    domain {
      name = var.web_domain
      type = "PRIMARY"
    }

    domain {
      name = var.root_domain
      type = "ALIAS"
    }

    dynamic "alert" {
      for_each = [
        "DEPLOYMENT_STARTED",
        "DEPLOYMENT_LIVE",
        "DEPLOYMENT_CANCELED",
        "DEPLOYMENT_FAILED",
        "DOMAIN_FAILED",
      ]
      content {
        rule = alert.value
        destinations {
          emails = var.alert_emails
          slack_webhooks {
            channel = var.slack_channel
            url     = var.slack_webhook_url
          }
        }
      }
    }

    static_site {
      name              = "web"
      source_dir        = "web"
      build_command     = "npm run build"
      output_dir        = "dist"
      index_document    = "index.html"
      catchall_document = "index.html" # SPA fallback

      github {
        repo           = var.github_repo
        branch         = var.github_branch
        deploy_on_push = false
      }

      env {
        key   = "VITE_API_BASE_URL"
        value = var.api_url
        scope = "BUILD_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "VITE_AUTH_CLIENT_ID"
        value = var.auth_client_id
        scope = "BUILD_TIME"
        type  = "GENERAL"
      }
    }

    # Order matters: the last rule catches every other host (bare domain, *.ondigitalocean.app).
    ingress {
      rule {
        match {
          authority {
            exact = var.web_domain
          }
          path {
            prefix = "/"
          }
        }
        component {
          name = "web"
        }
      }

      rule {
        match {
          path {
            prefix = "/"
          }
        }
        redirect {
          authority     = var.web_domain
          scheme        = "https"
          redirect_code = 301
        }
      }
    }
  }

  # branch: the Deploy DO Web workflow owns it after creation; an apply must not switch it back.
  # alert: the provider never reads the destinations back, so every apply would see a change and
  # redeploy the app. To change the alerts, see "Alerts" in the README.
  lifecycle {
    ignore_changes = [
      spec[0].static_site[0].github[0].branch,
      spec[0].alert,
    ]
  }
}

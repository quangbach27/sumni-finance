# The Go backend (image from GHCR). It does not deploy on push: use the "Deploy DO Backend" workflow.
resource "digitalocean_app" "this" {
  spec {
    name   = var.name
    region = var.region

    # The backend reaches the database over this network.
    vpc {
      id = var.vpc_id
    }

    # `zone` is left unset: the records are managed by the Cloudflare modules.
    domain {
      name = var.api_domain
      type = "PRIMARY"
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

    service {
      name               = "backend"
      http_port          = var.backend_port
      instance_size_slug = var.instance_size
      instance_count     = var.instance_count

      image {
        registry_type        = "GHCR"
        registry             = var.image_registry
        repository           = var.image_repository
        tag                  = var.initial_image_tag
        registry_credentials = var.ghcr_credentials
      }

      # Migrations run at startup, before the server listens.
      health_check {
        http_path             = "/healthz"
        initial_delay_seconds = 10
        period_seconds        = 10
        timeout_seconds       = 5
        failure_threshold     = 6
      }

      dynamic "alert" {
        for_each = ["CPU_UTILIZATION", "MEM_UTILIZATION"]
        content {
          rule     = alert.value
          operator = "GREATER_THAN"
          value    = 80 # percent
          window   = "FIVE_MINUTES"
          destinations {
            emails = var.alert_emails
            slack_webhooks {
              channel = var.slack_channel
              url     = var.slack_webhook_url
            }
          }
        }
      }

      env {
        key   = "APP_ENV"
        value = var.app_env
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "PORT"
        value = tostring(var.backend_port)
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "CORS_ALLOWED_ORIGINS"
        value = join(";", var.cors_allowed_origins)
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "RATE_LIMIT_PER_SECOND"
        value = tostring(var.rate_limit_per_second)
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "RATE_LIMIT_BURST"
        value = tostring(var.rate_limit_burst)
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "CLIENT_IP_HEADER"
        value = var.client_ip_header
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      # Left out when empty: the backend then does not check it.
      dynamic "env" {
        for_each = nonsensitive(var.origin_secret != "") ? [1] : []
        content {
          key   = "ORIGIN_SECRET"
          value = var.origin_secret
          scope = "RUN_TIME"
          type  = "SECRET"
        }
      }

      env {
        key   = "AUTH_CLIENT_ID"
        value = var.auth_client_id
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      # The backend loads DB_* and AUTH_SECRET_KEY from this secret at startup.
      env {
        key   = "DO_SECRET_NAME"
        value = var.secret_name
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "DO_SECRET_REGION"
        value = var.secret_region
        scope = "RUN_TIME"
        type  = "GENERAL"
      }

      env {
        key   = "DO_SECRETS_TOKEN"
        value = var.secrets_token
        scope = "RUN_TIME"
        type  = "SECRET"
      }

      # Not in the secret above, so that a failure to load it is also logged to Loki.
      env {
        key   = "LOKI_URL"
        value = var.loki_url
        scope = "RUN_TIME"
        type  = "SECRET"
      }

      env {
        key   = "LOKI_USER"
        value = var.loki_user
        scope = "RUN_TIME"
        type  = "SECRET"
      }

      env {
        key   = "LOKI_PASSWORD"
        value = var.loki_password
        scope = "RUN_TIME"
        type  = "SECRET"
      }
    }

    ingress {
      rule {
        match {
          path {
            prefix = "/"
          }
        }
        component {
          name = "backend"
        }
      }
    }
  }

  # Any spec change redeploys the app, so an apply ignores the whole spec after creation: only the
  # Deploy DO Backend workflow deploys. To change the spec from here, see "Good to know" in the README.
  lifecycle {
    ignore_changes = [spec]
  }
}

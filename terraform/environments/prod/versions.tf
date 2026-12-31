terraform {
  required_version = ">= 1.10"

  required_providers {
    linode = {
      source  = "linode/linode"
      version = "~> 4.11"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.30"
    }
    grafana = {
      source  = "grafana/grafana"
      version = "~> 5.3"
    }
  }
}

# Token from LINODE_TOKEN.
provider "linode" {}

# Token from CLOUDFLARE_API_TOKEN.
provider "cloudflare" {}

# Token from GRAFANA_CLOUD_ACCESS_POLICY_TOKEN.
provider "grafana" {
  alias = "cloud"
}

# Its tokens come from grafana_setup, in the same apply.
provider "grafana" {
  alias           = "stack"
  url             = module.grafana_setup.url
  auth            = module.grafana_setup.service_account_token
  sm_url          = module.grafana_setup.sm_url
  sm_access_token = module.grafana_setup.sm_access_token
}

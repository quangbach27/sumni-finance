terraform {
  required_version = ">= 1.10"

  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.114"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.30"
    }
  }
}

# Token from DIGITALOCEAN_TOKEN.
provider "digitalocean" {}

# Token from CLOUDFLARE_API_TOKEN. Not needed while cloudflare_account_id is empty.
provider "cloudflare" {}

terraform {
  required_version = ">= 1.10"

  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.114"
    }
  }
}

# Token from DIGITALOCEAN_TOKEN.
provider "digitalocean" {}

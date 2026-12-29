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
  }
}

# Token from LINODE_TOKEN.
provider "linode" {}

# Token from CLOUDFLARE_API_TOKEN.
provider "cloudflare" {}

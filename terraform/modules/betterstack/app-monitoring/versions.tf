terraform {
  required_version = ">= 1.10"

  required_providers {
    betterstack = {
      source  = "BetterStackHQ/betterstack"
      version = "~> 3.1"
    }
  }
}

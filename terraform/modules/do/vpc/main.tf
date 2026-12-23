# Private network shared by the app, the database and the bastion.
resource "digitalocean_vpc" "this" {
  name     = "${var.name}-vpc"
  region   = var.region
  ip_range = var.ip_range
}

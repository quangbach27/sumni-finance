# The app reads its DB credentials from DigitalOcean Secrets Manager (see terraform/README.md), so
# the password is kept out of the state.
resource "digitalocean_database_cluster" "this" {
  name       = "${var.name}-db"
  engine     = "pg"
  version    = var.engine_version
  region     = var.region
  size       = var.size
  node_count = var.node_count

  private_network_uuid = var.vpc_id

  skip_credentials = true
}

resource "digitalocean_database_db" "app" {
  cluster_id = digitalocean_database_cluster.this.id
  name       = var.db_name
}

# DigitalOcean cannot remove the cluster's public hostname, so this is what keeps the database
# private: only VPC addresses may connect. An app inside a VPC connects from a private address of
# the VPC, so an "app" rule is not needed.
resource "digitalocean_database_firewall" "this" {
  cluster_id = digitalocean_database_cluster.this.id

  dynamic "rule" {
    for_each = toset(var.allowed_cidrs)
    content {
      type  = "ip_addr"
      value = rule.value
    }
  }
}

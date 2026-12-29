# Managed Postgres, reachable only inside the VPC. The provider always exports the root password, so
# it ends up in the state.
resource "linode_database_postgresql_v2" "this" {
  label        = "${var.name}-db"
  region       = var.region
  engine_id    = "postgresql/${var.engine_version}"
  type         = var.type
  cluster_size = var.node_count

  private_network = {
    vpc_id        = var.vpc_id
    subnet_id     = var.subnet_id
    public_access = false
  }

  # Also applies inside the VPC: an address that is not listed is refused.
  allow_list = var.allowed_cidrs

  # Sunday 19:00 UTC, Monday 02:00 in Vietnam.
  updates = {
    day_of_week = 7
    hour_of_day = 19
    duration    = 4
    frequency   = "weekly"
  }

  lifecycle {
    prevent_destroy = true
  }
}

# Private network shared by the backend server and the database.
resource "linode_vpc" "this" {
  label  = "${var.name}-vpc"
  region = var.region
}

resource "linode_vpc_subnet" "this" {
  vpc_id = linode_vpc.this.id
  label  = "${var.name}-subnet"
  ipv4   = var.ip_range
}

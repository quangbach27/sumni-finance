# SSH jump host, used only to tunnel to the private database. It holds no credentials.
resource "digitalocean_ssh_key" "this" {
  name       = "${var.name}-bastion"
  public_key = var.ssh_public_key
}

# Changing the key or the cloud-init config recreates the droplet, with a new address.
resource "digitalocean_droplet" "this" {
  name       = "${var.name}-bastion"
  region     = var.region
  size       = var.size
  image      = var.image
  vpc_uuid   = var.vpc_id
  ssh_keys   = [digitalocean_ssh_key.this.id]
  monitoring = true

  user_data = templatefile("${path.module}/cloud-init.yaml.tftpl", {
    ssh_user       = var.ssh_user
    ssh_public_key = trimspace(var.ssh_public_key)
  })
}

resource "digitalocean_firewall" "this" {
  name        = "${var.name}-bastion"
  droplet_ids = [digitalocean_droplet.this.id]

  inbound_rule {
    protocol         = "tcp"
    port_range       = "22"
    source_addresses = var.ssh_allowed_cidrs
  }

  outbound_rule {
    protocol              = "tcp"
    port_range            = "1-65535"
    destination_addresses = [var.vpc_ip_range]
  }

  # DNS, time sync and package updates.
  dynamic "outbound_rule" {
    for_each = [
      { protocol = "udp", port = "53" },
      { protocol = "tcp", port = "53" },
      { protocol = "udp", port = "123" },
      { protocol = "tcp", port = "80" },
      { protocol = "tcp", port = "443" },
    ]
    content {
      protocol              = outbound_rule.value.protocol
      port_range            = outbound_rule.value.port
      destination_addresses = ["0.0.0.0/0"]
    }
  }
}

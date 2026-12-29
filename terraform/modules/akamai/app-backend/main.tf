# The server of the backend. Nothing connects to it directly: the API and SSH arrive through the
# Cloudflare Tunnel, which only opens outbound connections. Its first start installs what
# runs on it, from files/.
locals {
  setup_files = {
    for name in fileset("${path.module}/files", "[^.]*") : name => file("${path.module}/files/${name}")
  }

  user_data = templatefile("${path.module}/cloud-init.yaml.tftpl", {
    admin_user            = var.admin_user
    admin_ssh_public_key  = trimspace(var.admin_ssh_public_key)
    deploy_ssh_public_key = trimspace(var.deploy_ssh_public_key)
    tunnel_token          = var.tunnel_token
    setup_files           = base64gzip(jsonencode(local.setup_files))
  })
}

resource "linode_firewall" "this" {
  label           = "${var.name}-backend"
  inbound_policy  = "DROP"
  outbound_policy = "ACCEPT"

  # First setup and emergencies only.
  dynamic "inbound" {
    for_each = length(var.admin_ssh_cidrs) > 0 ? [1] : []
    content {
      label    = "admin-ssh"
      action   = "ACCEPT"
      protocol = "TCP"
      ports    = "22"
      ipv4     = var.admin_ssh_cidrs
    }
  }
}

resource "linode_instance" "this" {
  label     = "${var.name}-backend"
  region    = var.region
  type      = var.type
  image     = var.image
  swap_size = var.swap_size

  # The env files in /etc/sumni-finance are on this disk.
  disk_encryption = "enabled"

  # For root, which sshd refuses (see cloud-init). The API needs a key or a password.
  authorized_keys = [trimspace(var.admin_ssh_public_key)]

  interface_generation = "linode"

  # One interface, in the VPC. The 1:1 NAT gives it a public address, which it needs for outbound
  # traffic (tunnel, images, logs, backups, updates). The firewall drops everything inbound.
  linode_interfaces {
    firewall_id = linode_firewall.this.id

    default_route {
      ipv4 = true
    }

    vpc {
      subnet_id = var.subnet_id
      ipv4 {
        addresses {
          address         = var.vpc_address
          primary         = true
          nat_1_1_address = "auto"
        }
      }
    }
  }

  metadata {
    user_data = base64encode(local.user_data)
  }

  # These only matter on the first start. Without this, editing them would replace the server. Send
  # changes of files/ with update.sh.
  lifecycle {
    ignore_changes = [image, metadata, authorized_keys, swap_size]

    precondition {
      condition     = nonsensitive(length(local.user_data)) <= 16384
      error_message = "The cloud-init config is over 16 KB, which Linode may refuse. Make files/ smaller."
    }
  }
}

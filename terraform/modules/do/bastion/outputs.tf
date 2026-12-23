output "public_ip" {
  value = digitalocean_droplet.this.ipv4_address
}

output "ssh_user" {
  value = var.ssh_user
}

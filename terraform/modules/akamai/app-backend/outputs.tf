output "public_ip" {
  description = "The 1:1 NAT address. Answers only SSH from admin_ssh_cidrs."
  value       = one([for ip in linode_instance.this.ipv4 : ip if ip != var.vpc_address])
}

output "admin_user" {
  value = var.admin_user
}

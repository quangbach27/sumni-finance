# DNS zone of the apps. The registrar must point the domain at the nameservers in the outputs.
# The app modules leave `zone` unset on their domains, so this module is the only owner of the
# records.
resource "digitalocean_domain" "this" {
  name = var.domain
}

resource "digitalocean_record" "cname" {
  for_each = var.cname_targets

  domain = digitalocean_domain.this.id
  type   = "CNAME"
  name   = each.key
  value  = "${trimsuffix(each.value, ".")}."
  ttl    = var.ttl
}

# A bare domain cannot have a CNAME, so it points at App Platform's shared static addresses.
resource "digitalocean_record" "apex_ipv4" {
  for_each = toset(var.apex_ipv4)

  domain = digitalocean_domain.this.id
  type   = "A"
  name   = "@"
  value  = each.value
  ttl    = var.ttl
}

resource "digitalocean_record" "apex_ipv6" {
  for_each = toset(var.apex_ipv6)

  domain = digitalocean_domain.this.id
  type   = "AAAA"
  name   = "@"
  value  = each.value
  ttl    = var.ttl
}

resource "digitalocean_record" "extra" {
  for_each = var.extra_records

  domain   = digitalocean_domain.this.id
  type     = each.value.type
  name     = each.value.name
  value    = each.value.value
  priority = each.value.priority
  ttl      = var.ttl
}

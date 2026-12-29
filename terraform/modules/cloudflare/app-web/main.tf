# The web domain and the bare domain of the React site, served by a Worker that only has static
# assets.

# Created with a placeholder so that the domain can be attached. The "Deploy Cloudflare Web" workflow
# then owns its content and settings (web/wrangler.jsonc).
resource "cloudflare_workers_script" "this" {
  account_id         = var.account_id
  script_name        = var.worker_name
  main_module        = "worker.js"
  content            = <<-JS
    export default {
      fetch() {
        return new Response("Not deployed yet", { status: 503 });
      },
    };
  JS
  compatibility_date = "2026-12-01"

  lifecycle {
    ignore_changes = all
  }
}

# Also creates the DNS record and the certificate of the web domain. The zone must be active.
resource "cloudflare_workers_custom_domain" "this" {
  account_id = var.account_id
  zone_id    = var.zone_id
  hostname   = var.web_domain
  service    = cloudflare_workers_script.this.script_name
}

# Redirects only run on proxied hosts. The address is a placeholder: the redirect below answers
# every request, so nothing is ever sent to it.
resource "cloudflare_dns_record" "apex" {
  zone_id = var.zone_id
  type    = "AAAA"
  name    = var.root_domain
  content = "100::"
  proxied = true
  ttl     = 1 # automatic, required when proxied
}

# A zone has a single ruleset for this phase: add any other redirect of the domain here.
resource "cloudflare_ruleset" "redirects" {
  zone_id = var.zone_id
  name    = "Redirects"
  kind    = "zone"
  phase   = "http_request_dynamic_redirect"

  rules = [{
    ref         = "apex_to_web"
    description = "Redirect the bare domain to the web domain"
    action      = "redirect"
    expression  = "(http.host eq \"${var.root_domain}\")"
    enabled     = true

    action_parameters = {
      from_value = {
        status_code           = 301
        preserve_query_string = true
        target_url = {
          expression = "concat(\"https://${var.web_domain}\", http.request.uri.path)"
        }
      }
    }
  }]
}

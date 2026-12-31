# Infrastructure

The backend and the database run on Akamai (Linode, `terraform/modules/akamai`), the web app, DNS, API protection, tunnel and object storage on Cloudflare (`terraform/modules/cloudflare`), wired together in `terraform/environments/prod`. Region: Singapore (`sg-sin-2`).

`browser -> Cloudflare WAF and rate limit -> Tunnel -> server (cloudflared -> backend) -> private Postgres`

| Piece | Service |
|---|---|
| Backend | One Nanode 1 GB (`akamai/app-backend`) running the GHCR image with Docker Compose, at `https://api.deadun.site` |
| Web | Cloudflare Worker with only static assets (`cloudflare/app-web`), built from `web/` by GitHub Actions, at `https://www.deadun.site` |
| Network | One VPC (`akamai/vpc`, `10.200.0.0/24`). The server is only in the VPC, with a 1:1 NAT public address for outbound traffic; its firewall drops all inbound traffic |
| Database | Managed Postgres 18, 2 GB (`akamai/database`), **private**: no public access, and it accepts only the server's fixed VPC address |
| Way in | Cloudflare Tunnel (`cloudflare/tunnel`), for the API and for SSH. SSH also needs Cloudflare Access. `cloudflared` runs on the server as a systemd service, so SSH does not depend on Docker |
| Secrets | The `prod` GitHub environment, sent to the server by two workflows. Only the tunnel token comes from Terraform (see [Secrets](#secrets)) |
| Logs | Alloy on the server ships its journal to Loki (see [Logs](#logs)) |
| Metrics | Alloy also sends the metrics of the containers to Prometheus (see [Metrics](#metrics)) |
| Monitoring | Uptime checks of the web app and the API, Slack alerts and a dashboard in Grafana Cloud (`grafana/setup`, `grafana/monitoring`, see [Monitoring](#monitoring)) |
| Backups | Nightly encrypted dump to R2 (`cloudflare/r2-object-storage`), locked for 30 days, then deleted (see [Backups](#backups)) |
| DNS | Cloudflare zone (`cloudflare/zone`). `cloudflare/app-web` owns `www` and the bare domain, which redirects to `www`; `cloudflare/tunnel` owns `api` and `ssh` |
| API protection | Rate limit, body limit and timeouts in the backend, and Cloudflare in front of it (`cloudflare/api-protection`, see [API protection](#api-protection)) |

Commands below use:

```sh
tf() { terraform -chdir=terraform/environments/prod "$@"; }
```

## First-time setup

1. **Cloudflare:** in the dashboard, turn on R2 and Zero Trust once, and check that One-time PIN is a login method of Zero Trust. Create an API token for Terraform with Edit on: Workers Scripts, Workers R2 Storage, Cloudflare Tunnel, Access: Apps and Policies, Access: Service Tokens, Account API Tokens (account); Zone, Zone Settings, DNS, Zone WAF, Single Redirect, SSL and Certificates, Workers Routes (all zones). It can create other tokens: keep it on your machine only.
2. **Linode:** create a token with read/write on Linodes, Databases, VPCs and Firewalls.
3. **Grafana Cloud:** in the stack that receives the logs, create an access policy token for Terraform with `accesspolicies:read`, `accesspolicies:write`, `accesspolicies:delete`, `stacks:read` and `stack-service-accounts:write`. It can create other tokens: keep it on your machine only.
4. **Keys:** your own SSH key, a separate pair for GitHub Actions (`ssh-keygen -t ed25519 -N "" -f <file>`), and an `age` pair for the [backups](#backups).
5. **Create everything.** Copy `terraform.tfvars.example` to `terraform.tfvars` in `environments/prod` and fill it in. Then:
   ```sh
   export LINODE_TOKEN=... CLOUDFLARE_API_TOKEN=... GRAFANA_CLOUD_ACCESS_POLICY_TOKEN=...
   export TF_VAR_slack_webhook_url=...   # the same webhook as SLACK_WEBHOOK_URL
   tf init
   tf apply   # the database takes about 15 minutes
   ```
6. **Check the server.** Its first start installs Docker, `cloudflared` and everything in `modules/akamai/app-backend/files`, and opens the tunnel, which takes a few minutes. Port 22 stays closed: set up [SSH through the tunnel](#connecting-to-the-server), then:
   ```sh
   ssh ssh.deadun.site cloud-init status --wait   # "done"
   ```
   If the tunnel does not come up, see [Connecting to the server](#connecting-to-the-server) and read `/var/log/cloud-init-output.log` there.
7. **Create the app database:** Akamai only creates `defaultdb`, and its Terraform provider cannot add another. Open the [tunnel to the database](#connecting-to-the-database), then:
   ```sh
   PGPASSWORD="$(tf output -raw db_password)" \
     createdb -h localhost -p 5433 -U "$(tf output -raw db_username)" --maintenance-db=defaultdb sumni_finance
   ```
8. **GitHub:** create the `prod` environment (repo Settings > Environments), limit its deployments to the default branch, and add everything under [Secrets](#secrets).
9. **Go live:** deploy the backend (see [Deploying](#deploying)). It creates its tables in `sumni_finance`. Until then the API answers with an error of Cloudflare.
10. **Logs, metrics and backups:** run **Rotate Server Keys** with `all`. None of them works before that.
11. In WorkOS, add `https://www.deadun.site` to the allowed origins. In the application's **Redirects** tab, set the default redirect URI to `https://www.deadun.site/callback` and the initiate login URI to `https://www.deadun.site/login` (used when sign-in starts outside the app, e.g. from an invitation email).
12. Deploy the web app and attach its domain: see [Web app](#web-app).

For a domain that is not on Cloudflare yet: add its existing DNS records to `extra_records` of the `cloudflare/zone` module, apply with `-target=module.cloudflare_zone`, check that DNSSEC is off, set the `cloudflare_nameservers` output at the registrar, and wait until the zone is active.

## Secrets

The `prod` GitHub environment is the only place to change a value. The server keeps copies in `/etc/sumni-finance` (root only), which the workflows overwrite, so an edit there is lost:

| File | Written by | Used by |
|---|---|---|
| `backend.env` | **Deploy Akamai Backend**, every time | the backend |
| `backup.env` | **Rotate Server Keys**, `backup` or `all` | the nightly dump |
| `alloy.env` | **Rotate Server Keys**, `alloy` or `all` | shipping logs to Loki and metrics to Prometheus |
| `cloudflared.env` | Terraform, on the first start only | the tunnel, which both workflows need |

The files are not encrypted one by one: the server would need the key next to them. The disk is encrypted, and containers cannot reach the metadata service, which holds the tunnel token (`block-metadata.service`).

| Kind | Name | Value |
|---|---|---|
| var | `DB_HOST`, `DB_PORT`, `DB_USERNAME` | `db_host`, `db_port`, `db_username` outputs |
| secret | `DB_PASSWORD` | `db_password` output |
| var | `AUTH_CLIENT_ID` | WorkOS client id, used by the backend and the web build |
| secret | `AUTH_SECRET_KEY` | WorkOS API key |
| secret | `ACCESS_CLIENT_ID`, `ACCESS_CLIENT_SECRET` | `access_client_id`, `access_client_secret` outputs |
| secret | `DEPLOY_SSH_KEY` | private key of the GitHub Actions pair |
| var | `DEPLOY_SSH_KNOWN_HOSTS` | host key of the server, see below |
| var | `API_URL` | `api_url` output |
| var | `WEB_URL` | `https://www.deadun.site`, without a final slash. Also the origin the API accepts |
| secret | `CLOUDFLARE_API_TOKEN` | Cloudflare token for the web deploy, not the Terraform one (see [Web app](#web-app)) |
| var | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id |
| var | `R2_ENDPOINT` | `r2_endpoint` output |
| var | `R2_BUCKET` | `name` of `db-dumps` in the `r2_buckets` output |
| secret | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | `access_key_id`, `secret_access_key` of the same |
| var | `AGE_RECIPIENT` | `age` public key (`age1...`), never the private one |
| secret | `SLACK_WEBHOOK_URL` | told about each deploy and key rotation. Not sent to the server |
| var | `LOKI_URL`, `LOKI_USER` | full push URL (`https://<host>/loki/api/v1/push`) and user |
| secret | `LOKI_PASSWORD` | Loki token |
| var | `PROM_URL`, `PROM_USER` | full push URL (`https://<host>/api/prom/push`) and user |
| secret | `PROM_PASSWORD` | Prometheus token |

The other backend variables are in `.github/workflows/deploy-akamai-backend.yml`. A new variable must be added there and to `BACKEND_KEYS` in `deploy-backend.sh` of the server; run `update.sh` (see [Changing the server](#changing-the-server)) before the next deploy, because the server refuses names it does not know.

```sh
# DEPLOY_SSH_KNOWN_HOSTS
echo "ssh.deadun.site $(ssh ssh.deadun.site cat /etc/ssh/ssh_host_ed25519_key.pub)"

# Send secrets without showing them
tf output -raw db_password | gh secret set DB_PASSWORD --env prod
tf output -raw access_client_secret | gh secret set ACCESS_CLIENT_SECRET --env prod
tf output -json r2_buckets | jq -j '."db-dumps".access_key_id' | gh secret set R2_ACCESS_KEY_ID --env prod
tf output -json r2_buckets | jq -j '."db-dumps".secret_access_key' | gh secret set R2_SECRET_ACCESS_KEY --env prod
gh secret set DEPLOY_SSH_KEY --env prod < <private key file>
```

### Rotating keys

Change the value in the GitHub environment, then run **Rotate Server Keys** with the target. It does not restart the API. If Loki or Prometheus refuses the new login or Alloy does not start with it, the server keeps the old keys and the workflow fails.

| Key | Steps |
|---|---|
| Loki token | Create a second token in the same Grafana Cloud policy, change `LOKI_PASSWORD`, rotate `alloy`, check that logs arrive, delete the old token. With an expired token the API keeps working, but logs are missing from Loki without any alert |
| Prometheus token | The same with `PROM_PASSWORD`; check that metrics arrive |
| R2 key | `tf apply -replace='module.r2_object_storage[0].cloudflare_account_token.this["db-dumps"]'`, change both `R2_*KEY*` secrets, rotate `backup`. The old key stops working at once, so finish before 02:00 |
| Slack webhook | Change `SLACK_WEBHOOK_URL`. The workflows use the new one at once, there is nothing to rotate. For the alerts, also run `tf apply` with the new `TF_VAR_slack_webhook_url` |
| `age` key | Change `AGE_RECIPIENT`, rotate `backup`. Keep the old private key until the dumps made with it are gone |
| Backend values | Change them, then deploy the same tag again |
| Tunnel token | Not from GitHub: `sudoedit /etc/sumni-finance/cloudflared.env` on the server, then `sudo systemctl restart cloudflared` |

After rotating `backup`, `sudo systemctl start backup-db` on the server tests the new keys. The dump stays locked for 30 days like any other.

## Deploying

All workflows are started by hand (Actions > the workflow > Run workflow; leave "Use workflow from" on `main`). The backend and the web are deployed independently; when the web needs an API change, deploy the backend first:

- **Deploy Akamai Backend**: enter the image tag, the full SHA shown in the summary of a successful **Backend Commit Stage** run. The API is down for a few seconds while the container restarts. If the new version does not become healthy, the server goes back to the previous tag and values, and the workflow fails. Roll back by deploying an older SHA.
- **Rotate Server Keys**: sends new keys for the backups, logs and metrics, see [Rotating keys](#rotating-keys).
- **Deploy Cloudflare Web**: enter the branch (default `develop`); GitHub Actions builds its latest commit and uploads it to the Worker in `web/wrangler.jsonc`. Roll back by deploying a good branch, or with `npx wrangler rollback` in `web/`.

### Changing the server

What runs on the server is in `terraform/modules/akamai/app-backend/files`. A new server gets these files from Terraform, but Terraform does not update an existing one. After changing a file, send it:

```sh
terraform/modules/akamai/app-backend/update.sh ops@ssh.deadun.site
```

It does not restart the backend; a change to its part of `compose.yml` applies with the next deploy.

## Connecting to the server

Install `cloudflared` and add this to `~/.ssh/config`. The first connection opens a browser, where you sign in with a PIN sent to an address of `access_emails`:

```
Host ssh.deadun.site
  User ops
  ProxyCommand cloudflared access ssh --hostname %h
```

- **The tunnel is down:** add your address (`curl -4 ifconfig.me`, plus `/32`) to `admin_ssh_cidrs`, run `tf apply`, and connect to the `backend_public_ip` output. Empty the list afterwards.
- **SSH is broken too:** use Lish in Cloud Manager. No user has a password, so first power the server off and reset the root password there.

## Connecting to the database

It cannot be reached from a laptop directly, only through the server:

```sh
# 1. Tunnel (leave it running)
ssh -N -L "5433:$(tf output -raw db_host):$(tf output -raw db_port)" ops@ssh.deadun.site

# 2. In another terminal
PGPASSWORD="$(tf output -raw db_password)" \
  psql "host=localhost port=5433 dbname=sumni_finance user=$(tf output -raw db_username) sslmode=require"
```

## Logs

Everything on the server logs to its journal, which Alloy (`config.alloy`) sends to Loki. Each source has its own `service_name`:

- Backend: `{service_name="sumni-finance-backend", env="prod"} | json`
- Others: `cloudflared`, `alloy`, `backup-db`, `ssh`, `system` (kernel and login sessions), and any other systemd service.

On the server: `sudo journalctl CONTAINER_NAME=sumni-finance-backend -f`. It keeps at most 500 MB. While Loki is unreachable, Alloy retries for some minutes, then drops the lines; the journal still has them. For Grafana Cloud, `LOKI_USER` is the numeric Loki user id and `LOKI_PASSWORD` an access policy token with only `logs:write`.

The database's own logs are not shipped.

## Metrics

Every minute, Alloy sends the CPU, memory, network and disk I/O of each container (`name` is `sumni-finance-backend` or `alloy`) to Prometheus, using its built-in cAdvisor. `cloudflared`, the backup, the server as a whole and the database are not covered.

- Memory: `container_memory_working_set_bytes{env="prod"}`; the limit is `container_spec_memory_limit_bytes`
- CPU cores: `sum by (name) (rate(container_cpu_usage_seconds_total{env="prod"}[5m]))`; the limit is `container_spec_cpu_quota / container_spec_cpu_period`
- Restarts: `changes(container_start_time_seconds{env="prod"}[1h])`

For Grafana Cloud, `PROM_USER` is the numeric Prometheus user id, not the Loki one, and `PROM_PASSWORD` an access policy token with only `metrics:write`.

cAdvisor needs a privileged container with the Docker socket and the disk of the server (read-only), so whoever controls Alloy controls the server. Never publish a port of it.

## Monitoring

`tf output -raw grafana_dashboard_url` prints the address of the dashboard: alerts and uptime, containers with their limits, and logs. It is changed in `modules/grafana/monitoring/files/dashboard.json`, not in Grafana.

**Following one request:** copy the `Correlation-ID` header of its response (network tab of the browser) into **Correlation ID** at the top of the dashboard. **Log source** must include `sumni-finance-backend`, and the time range the request.

| Check | How | Every | Runs in 31 days | Free plan | Alerts when at least 80% failed in |
|---|---|---|---|---|---|
| `https://www.deadun.site` | browser script (`files/website-check.js`) | 5 minutes | 8,928 | 10,000 browser | 15 minutes |
| `https://api.deadun.site/healthz` | HTTP, must answer 200 | 1 minute | 44,640 | 100,000 API | 3 minutes |

- Both run from Singapore only. Another location, or a shorter interval of the browser check, exceeds the free plan for the browser check. Other checks in the same Grafana organization count too.
- Alerts go to Slack, also when a check stops sending results. Right after the first apply, a "no data" alert may arrive and resolve by itself.
- The browser check looks for the title, heading and login button of the home page. After changing one of them, change the script and run `tf apply`.
- **Backend errors** alerts when the backend logs 3 or more lines at level `ERROR` in 5 minutes (`error_log_threshold` in `modules/grafana/monitoring/alerts.tf`). Client errors (4xx) are not logged at that level. It stays silent when no logs arrive.
- `/healthz` does not use the database, so a database outage raises an alert only through the errors of the requests that fail.

## Backups

`backup-db.timer` dumps the database every night at 02:00 Vietnam time to `daily/` in the `sumni-finance-prod-db-dumps` bucket. **Nothing alerts when it fails or does not run**, so check it now and then: `{service_name="backup-db"}` in Loki, or the commands below.

- **Check:** the script reads the whole dump back before uploading it, so a cut-off or damaged one is never uploaded.
- **Encryption:** with `age` and the public key `AGE_RECIPIENT`. The private key is only in the password manager and an offline copy. **Without it, no dump can be read.** To create a pair, on your own machine: `brew install age`, then `age-keygen`. After changing it, keep the old private key until the dumps made with it are gone.
- **Lock:** nobody can change or delete a dump in `daily/` for 30 days with the server's key; only the Cloudflare account and Terraform can remove the lock. Test dumps stay that long too. They are deleted after 31 days. Objects outside `daily/` are kept, unlocked.

Akamai also keeps its own backups of the cluster.

```sh
sudo systemctl start backup-db       # dump now
systemctl list-timers backup-db      # next run
sudo journalctl -u backup-db -n 20   # result
```

**Restore:** download a dump (Cloudflare dashboard > R2), open the [tunnel to the database](#connecting-to-the-database), and restore into a new database, so the current one stays until you have checked the result. Delete the decrypted file and the key file afterwards:

```sh
age --decrypt --identity <private key file> --output <file> <file>.age
createdb -h localhost -p 5433 -U <user> --maintenance-db=defaultdb sumni_finance_restored
pg_restore -h localhost -p 5433 -U <user> -d sumni_finance_restored --no-owner --no-acl --exit-on-error <file>
```

To switch, set `DB_NAME` in `.github/workflows/deploy-akamai-backend.yml` to the restored database and deploy the same tag again. The backups follow it.

**Another bucket:** add an entry to `buckets` of `module "r2_object_storage"` in `environments/prod/main.tf`. It gets its own access key in the `r2_buckets` output.

## API protection

The backend limits each client IP to `RATE_LIMIT_PER_SECOND` (20) with bursts of `RATE_LIMIT_BURST` (60), answered with 429, and bodies to 1 MiB (413). `/healthz` is exempt. It reads the client IP from `CF-Connecting-IP`, which Cloudflare always overwrites; only the tunnel can reach the backend, so nobody can fake it.

In front of it, the Cloudflare WAF blocks every API path except `/api/*`, `/public/*` (webhooks) and `/healthz`: any other new path must be added to `api_paths` in `modules/cloudflare/api-protection/main.tf`, which the rate limit uses too. Keep **Bot Fight Mode** off: on the Free plan it cannot be limited to some paths and may challenge API calls.

## Web app

The Worker `sumni-finance-prod-web` only serves the files of `web/dist`; it has no code. Terraform (`cloudflare/app-web`) creates it with a placeholder that answers 503, and owns `www`, the bare domain and its redirect. The **Deploy Cloudflare Web** workflow owns the content and settings of the Worker (`web/wrangler.jsonc`); Terraform ignores changes to them. If a plan wants to recreate the Worker, do not apply it: that would put the placeholder back.

First deploy, once the zone is active:

1. Create a Cloudflare API token for GitHub Actions with only Workers Scripts: Edit, limited to this account. Add it to the `prod` GitHub environment as `CLOUDFLARE_API_TOKEN`, with the variables `CLOUDFLARE_ACCOUNT_ID` and `WEB_URL` (`https://www.deadun.site`).
2. Run `tf plan -out=web.tfplan`. Stop if it changes the backend server, the database, the VPC, the zone, the tunnel or anything of the API protection. Then run `tf apply web.tfplan` and delete `environments/prod/web.tfplan`: it contains secrets. If it fails because `www` already has a DNS record, plan and apply again. `www` is unreachable until its certificate is ready, then answers 503 until the next step.
3. Run **Deploy Cloudflare Web**. GitHub only offers it once the workflow is on `main`; before that, deploy from `web/` (with `CLOUDFLARE_API_TOKEN` exported):
   ```sh
   npm ci
   VITE_API_BASE_URL=https://api.deadun.site VITE_AUTH_CLIENT_ID=<auth_client_id> npm run build
   CLOUDFLARE_ACCOUNT_ID=<account id> npx wrangler deploy
   ```
4. Set `workers_dev` to `false` in `web/wrangler.jsonc`, and deploy again. If the check fails because the deploy detached the domain, declare `www` as a `custom_domain` route in `web/wrangler.jsonc` and remove `cloudflare_workers_custom_domain.this` from `modules/cloudflare/app-web`.
5. Check that `curl -I https://www.deadun.site/login` answers 200, that `curl -I 'https://deadun.site/login?a=1'` redirects to the same path on `www`, and that signing in works.

## Good to know

- **State:** a local, git-ignored file, `terraform/environments/prod/terraform.tfstate`. Only the machine that has it can apply. Keep the disk of that machine encrypted, and a backup encrypted with `age`: without it, every resource must be imported by hand. It holds the database password, the tunnel token, the Access service token, the R2 keys, the Grafana tokens and the Slack webhook in plain text.
- **Server updates:** security patches of Ubuntu install by themselves. Docker and `cloudflared` upgrades (`sudo apt update && sudo apt upgrade`) and reboots are manual; everything starts again after a reboot. After a `cloudflared` upgrade, run `sudo systemctl restart cloudflared`, which cuts the SSH connection and takes the API down for a few seconds. Cloudflare supports a version for one year.
- **Replacing the server:** changes to cloud-init, the image or the SSH keys in Terraform are ignored for an existing server. To apply them, run `tf apply -replace=module.backend.linode_instance.this` and, after it, wait for the tunnel. Then update `DEPLOY_SSH_KNOWN_HOSTS`, deploy, and run **Rotate Server Keys** with `all`. It holds no data, but the API is down meanwhile.
- **Client id:** after changing `AUTH_CLIENT_ID`, deploy both the backend and the web.
- **Alerts:** Slack shows the start and result of each deploy and key rotation, and when the web app or the API is down or the backend logs errors (see [Monitoring](#monitoring)). Linode emails about high CPU of the server. Nothing alerts about the backups or the database itself.
- **Deleting the database or a bucket:** Terraform refuses (`prevent_destroy`).
- **Login domain:** `VITE_AUTH_API_HOSTNAME` is not set, so WorkOS's default domain is used. Production needs a custom one (see `web/src/shared/config/env.ts`).

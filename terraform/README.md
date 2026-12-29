# Infrastructure

The backend and the database run on DigitalOcean (`terraform/modules/do`), the web app, DNS and API protection on Cloudflare (`terraform/modules/cloudflare`), wired together in `terraform/environments/prod`. Region: Singapore (`sgp1`; App Platform calls it `sgp`).

| Piece | Service |
|---|---|
| Backend | App Platform app (`do/app-backend`) running the GHCR image, at `https://api.deadun.site` |
| Web | Cloudflare Worker with only static assets (`cloudflare/app-web`), built from `web/` by GitHub Actions, at `https://www.deadun.site` |
| Network | One VPC (`do/vpc`, `10.100.0.0/20`) shared by the backend, the database and the bastion |
| Database | Managed Postgres 18 (`do/database`), **private**: its firewall accepts only VPC addresses. DigitalOcean keeps a public hostname for it, but connections to that are refused |
| Bastion | Off by default (see [Connecting to the database](#connecting-to-the-database)). Small droplet (`do/bastion`) for SSH tunnels to the database. SSH by key only, from `bastion_ssh_allowed_cidrs` only |
| Secrets | One DigitalOcean Secrets Manager secret holding `DB_*` and `AUTH_SECRET_KEY`, read by the backend at startup (`configs.LoadSecrets`) |
| Logs | Backend: Loki and the DigitalOcean control panel. Database: control panel only (see [Logs](#logs)) |
| Alerts | App Platform alerts of the backend and usage alerts of the database, to Slack and email (see [Alerts](#alerts)) |
| DNS | Cloudflare zone (`cloudflare/zone`). `cloudflare/app-web` owns `www` and the bare domain, which redirects to `www` |
| API protection | Rate limit, body limit and timeouts in the backend. Cloudflare in front of the API (`cloudflare/api-protection`, see [Cloudflare](#cloudflare)) |

## First-time setup

1. Run **Backend Commit Stage** so the image exists in GHCR. Images older than the `DO_SECRET_NAME` support cannot start here.
2. Create two DigitalOcean API tokens for the app and CI: one with only `secret:read` (`secrets_token`), one that can only read and update apps (for GitHub Actions). `ghcr_credentials` is `<user>:<classic PAT with read:packages>`.
3. Create the Slack webhook (see [Alerts](#alerts)), then configure Terraform. Copy `terraform.tfvars.example` to `terraform.tfvars` in `environments/prod` and fill it in, then:
   ```sh
   tf() { terraform -chdir=terraform/environments/prod "$@"; }
   export DIGITALOCEAN_TOKEN=...                           # your own token, to create everything
   export TF_VAR_ghcr_credentials=... TF_VAR_secrets_token=... TF_VAR_slack_webhook_url=...
   export TF_VAR_loki_url=... TF_VAR_loki_user=... TF_VAR_loki_password=...   # see Logs
   tf init
   ```
4. Create the network and the database: `tf apply -target=module.vpc -target=module.database`.
5. Create the secret. Terraform has no resource for it, which also keeps the values out of the state. Put these keys in a private file, then delete the file:
   ```sh
   # DB_HOST: db_private_host output (the public host is blocked)
   # DB_PORT, DB_NAME, DB_USERNAME: db_port, db_name and db_username outputs
   # DB_PASSWORD: doctl databases connection <db_cluster_id output> --format Password
   # DB_SSLMODE=require
   # AUTH_SECRET_KEY: the WorkOS API key
   doctl secrets create sumni-finance-prod-backend --region sgp1 --from-env-file <file>
   ```
   Every key is required: the backend refuses to start and names the missing ones. Quote values that contain `#`, `$` or spaces.
6. Create the backend: `tf apply -target=module.backend`.
7. DNS and API protection: follow [Moving to Cloudflare](#moving-to-cloudflare).
8. In WorkOS, add `https://www.deadun.site` to the allowed origins. In the application's **Redirects** tab, set the default redirect URI to `https://www.deadun.site/callback` and the initiate login URI to `https://www.deadun.site/login` (used when sign-in starts outside the app, e.g. from an invitation email).
9. Create the `prod` GitHub environment (repo Settings > Environments) and add these to it:

| Kind | Name | Value |
|---|---|---|
| secret | `DIGITALOCEAN_ACCESS_TOKEN` | the read/update apps token |
| var | `AUTH_CLIENT_ID` | WorkOS client id, used by the backend and the web build |
| var | `DO_BACKEND_APP_ID` | `backend_app_id` output |
| var | `API_URL` | `api_url` output |
| secret | `CLOUDFLARE_API_TOKEN` | Cloudflare token for the web deploy, not the Terraform one (see [Web app](#web-app)) |
| var | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id |
| var | `WEB_URL` | address checked after a Cloudflare web deploy, without a final slash |

10. Deploy the web app and attach its domain: see [Web app](#web-app).

## Deploying

All workflows are started by hand (Actions > the workflow > Run workflow; leave "Use workflow from" on `main`). The backend and the web are deployed independently; when the web needs an API change, deploy the backend first:

- **Deploy DO Backend**: enter the image tag, the full SHA shown in the summary of a successful **Backend Commit Stage** run. Roll back by deploying an older SHA. The deploy is skipped if that tag and `AUTH_CLIENT_ID` are already running and healthy; to restart the backend, use the control panel.
- **Deploy Cloudflare Web**: enter the branch (default `develop`); GitHub Actions builds its latest commit and uploads it to the Worker in `web/wrangler.jsonc`. Roll back by deploying a good branch, or with `npx wrangler rollback` in `web/`.

### Applying backend spec changes

This redeploys the backend.

1. Comment out the `lifecycle` block in `modules/do/app-backend/main.tf`.
2. Set `initial_image_tag` in `terraform.tfvars` to the SHA that should be running. Terraform now controls the tag too: an old value rolls the backend back.
3. Run `tf plan -target=module.backend -out=backend.tfplan`. The app must be updated in place; changes to secrets and alerts are expected. Stop if it replaces the app, removes the VPC or changes the tag unexpectedly.
4. Run `tf apply backend.tfplan`, then delete `environments/prod/backend.tfplan`: it contains secrets.
5. Put the `lifecycle` block back. Without it, later applies may redeploy the backend or roll back its image.

## Connecting to the database

The database cannot be reached from a laptop directly, only through a tunnel over the bastion. The bastion is off by default: its code is commented out in `environments/prod`. Always keep `-target`, so nothing else changes.

**Turn it on:**

1. Uncomment `module "bastion"` in `main.tf`, and `bastion_ip` and `bastion_user` in `outputs.tf`.
2. Set `bastion_ssh_allowed_cidrs` in `terraform.tfvars` to your current address (`curl -4 ifconfig.me`, plus `/32`).
3. Run `tf init`, then `tf apply -target=module.bastion` (3 to add). Wait a few minutes for its first start. It gets a new address each time.

**Turn it off when finished:** comment the same blocks out again and run `tf apply -target=module.bastion` (3 to destroy). It holds no data.

**Open the tunnel:**

```sh
tf() { terraform -chdir=terraform/environments/prod "$@"; }

# 1. Tunnel (leave it running)
ssh -N -L "5433:$(tf output -raw db_private_host):$(tf output -raw db_port)" \
  "$(tf output -raw bastion_user)@$(tf output -raw bastion_ip)"

# 2. In another terminal. Password: doctl databases connection <db_cluster_id output> --format Password
psql "host=localhost port=5433 dbname=$(tf output -raw db_name) user=$(tf output -raw db_username) sslmode=require"
```

- **SSH times out:** your address changed. Update `bastion_ssh_allowed_cidrs` and run `tf apply -target=module.bastion`.
- The `bastion` user has no sudo and root login is off. Security updates install automatically; to rebuild the droplet, run `tf apply -replace=module.bastion.digitalocean_droplet.this` (its address changes).

## Logs

The backend writes JSON logs to stderr and also ships them to Loki. Query them with `{service_name="sumni-finance-backend", env="prod"} | json`. The DigitalOcean control panel has them too (the app's Runtime Logs), and the Postgres logs (database > Logs). There is no 5xx alert.

- **Credentials:** the app's `LOKI_URL` (full push URL, `https://<host>/loki/api/v1/push`), `LOKI_USER` and `LOKI_PASSWORD` env vars, from `TF_VAR_loki_*`. For Grafana Cloud, the user is the numeric Loki user id and the password an access policy token with only `logs:write`.
- **Existing app:** an apply does not add or change these variables (see [Good to know](#good-to-know)). Set them in the control panel (app > `backend` component > Environment Variables, encrypted, run time), which redeploys the app. Deploys keep them.
- **When Loki is unreachable:** the backend keeps running and drops the lines it cannot send. Look for `loki:` lines in the Runtime Logs, which always have everything.

## API protection

The backend limits each client IP to `RATE_LIMIT_PER_SECOND` (20) with bursts of `RATE_LIMIT_BURST` (60), answered with 429, and bodies to 1 MiB (413). Limits are counted per instance. `/healthz` is exempt.

- **`CLIENT_IP_HEADER` must be set** (`do-connecting-ip`, or `X-Client-IP` behind Cloudflare). Without it the backend sees only the ingress address, so all users share one limit.
- **Existing app:** a normal apply does not add these variables. Add them with a [backend spec apply](#applying-backend-spec-changes), which can deploy the first image with rate limiting at the same time.
- **During a flood, without Cloudflare:** turn on **Enhanced threat protection** (app > Settings) and check web login, API calls and `/healthz`, since it may challenge them. Turn it off afterwards.

## Cloudflare

`browser -> WAF and rate limit -> Worker on api.deadun.site -> <app>.ondigitalocean.app`

The WAF blocks every API path except `/api/*`, `/public/*` (webhooks) and `/healthz`: any other new path must be added to `api_paths` in `modules/cloudflare/api-protection/main.tf`, which the rate limit uses too. The Worker adds `X-Client-IP` and `X-Origin-Secret`; the backend answers 403 to requests without the secret, so nobody can go around Cloudflare. For the web app, see [Web app](#web-app). Keep **Bot Fight Mode** off: on the Free plan it cannot be limited to some paths and may challenge API calls. Workers Free allows 100,000 requests a day; requests for the web app's static files are free and do not count.

### Moving to Cloudflare

Review `tf plan` before each apply.

1. In Cloudflare, use any account (do not add the domain by hand) and open **Compute > Workers & Pages** once to choose the account's `workers.dev` subdomain. Create an API token (User settings > API tokens, from scratch) with Edit on: Workers Scripts (account); Zone, Zone Settings, DNS, Zone WAF, Single Redirect, SSL and Certificates, Workers Routes (all zones of the account, since this one does not exist yet). Export it as `CLOUDFLARE_API_TOKEN`. In `terraform.tfvars`, set `cloudflare_account_id` and `origin_secret` (from `openssl rand -hex 32`).
2. Compare all current DNS records (email MX and TXT, WorkOS) with `extra_records` of the `cloudflare/zone` module, and add the missing ones. Run `tf init`, then `tf apply -target=module.cloudflare_zone -target=module.cloudflare_api_protection`. Nothing changes for users. The target includes the backend app it depends on: stop if the plan changes it.
3. Check that DNSSEC is off, then set the `cloudflare_nameservers` output at the registrar. Wait until the zone is active, then about a day more, since resolvers may cache the old nameservers.
4. Test the Worker: `curl -i https://<cloudflare_worker_name output>.<account subdomain>.workers.dev/api/v1/organizations` answers 401 (from the backend).
5. Set `api_through_cloudflare = true` and run `tf apply -target=module.cloudflare_api_protection`, with `ignore_changes` of the backend still active. The API is unreachable until its certificate is ready. If the apply fails because the hostname already has a DNS record, run it again.
6. At least 35 minutes later, do a [backend spec apply](#applying-backend-spec-changes): it sets `CLIENT_IP_HEADER=X-Client-IP` and `ORIGIN_SECRET` together. Not sooner: the old DNS record is cached for up to 30 minutes, and clients that still use it would get 403. Until then all users share one rate limit.
7. Check that `https://api.deadun.site/.env` is blocked, `https://<app>.ondigitalocean.app/api/v1/organizations` answers 403, and the web app works.
8. After a few days, remove `api.deadun.site` from the backend app (control panel: app > Networking > Domains), and the `domain` block of `app-backend` from Terraform. App Platform cannot renew its certificate for a domain behind another CDN.

**Rollback (before step 8):** set `api_through_cloudflare = false` and do a [backend spec apply](#applying-backend-spec-changes) first, which removes `ORIGIN_SECRET`. Once it is live, put `ignore_changes` back and run `tf apply -target=module.cloudflare_api_protection`.

**Rotating the secret:** remove `ORIGIN_SECRET` from the app in the control panel, change `origin_secret` and run `tf apply -target=module.cloudflare_api_protection`, then set the new value on the app (encrypted).

### Web app

The Worker `sumni-finance-prod-web` only serves the files of `web/dist`; it has no code. Terraform (`cloudflare/app-web`) creates it with a placeholder that answers 503, and owns `www`, the bare domain and its redirect. The **Deploy Cloudflare Web** workflow owns the content and settings of the Worker (`web/wrangler.jsonc`); Terraform ignores changes to them. If a plan wants to recreate the Worker, do not apply it: that would put the placeholder back.

First deploy, once the zone is active:

1. Create a Cloudflare API token for GitHub Actions with only Workers Scripts: Edit, limited to this account. It can also overwrite the API Worker, so keep it in the `prod` GitHub environment. Add it there as `CLOUDFLARE_API_TOKEN`, with the variables `CLOUDFLARE_ACCOUNT_ID` and `WEB_URL` (`https://www.deadun.site`).
2. Run `tf plan -out=web.tfplan`. Stop if it changes the backend app, the database, the VPC, the zone or anything of the API protection (moves in the state are fine). Then run `tf apply web.tfplan` and delete `environments/prod/web.tfplan`: it contains secrets. If it fails because `www` already has a DNS record, plan and apply again. `www` is unreachable until its certificate is ready, then answers 503 until the next step.
3. Run **Deploy Cloudflare Web**. GitHub only offers it once the workflow is on `main`; before that, deploy from `web/` (with `CLOUDFLARE_API_TOKEN` exported):
   ```sh
   npm ci
   VITE_API_BASE_URL=https://api.deadun.site VITE_AUTH_CLIENT_ID=<auth_client_id> npm run build
   CLOUDFLARE_ACCOUNT_ID=<account id> npx wrangler deploy
   ```
4. Set `workers_dev` to `false` in `web/wrangler.jsonc`, and deploy again. If the check fails because the deploy detached the domain, declare `www` as a `custom_domain` route in `web/wrangler.jsonc` and remove `cloudflare_workers_custom_domain.this` from `modules/cloudflare/app-web`.
5. Check that `curl -I https://www.deadun.site/login` answers 200, that `curl -I 'https://deadun.site/login?a=1'` redirects to the same path on `www`, and that signing in works.

## Alerts

The backend app reports started, live, cancelled and failed deployments, and failed domains. It also reports CPU or memory above 80% for 5 minutes. The database reports CPU or disk above 80%, or memory above 90%, for 5 minutes. Everything goes to `slack_channel` and `alert_emails`. A failed web deploy shows only in GitHub Actions.

- **Slack webhook:** create a Slack app with **Incoming Webhooks** turned on and add a webhook for the channel. A webhook belongs to one channel, so `slack_channel` must name the same one. Pass the URL as `TF_VAR_slack_webhook_url`; anyone who has it can post to the channel.
- **Emails:** they must belong to members of the DigitalOcean team.
- **Changing database alerts:** a normal apply; nothing restarts.
- **Changing app alerts:** after the app exists, an apply ignores changes to its alerts, webhook, channel and emails without a warning. To apply one (this redeploys the backend):
  1. Temporarily set `ignore_changes` to `[spec[0].service[0].image[0].tag]` in `modules/do/app-backend/main.tf`.
  2. Run `tf plan -target=module.backend -out=alerts.tfplan`. Stop if it replaces the app, removes the VPC or changes anything else you do not expect.
  3. Run `tf apply alerts.tfplan`, then delete `environments/prod/alerts.tfplan`: it contains secrets.
  4. Put `ignore_changes` back.

## Good to know

- **Backend app spec:** Terraform sets it only when it creates the app, so a normal apply never redeploys the backend. Later changes to it in Terraform (env vars, instance size, tokens, domain, alerts) are ignored without a warning. To apply one, see [Applying backend spec changes](#applying-backend-spec-changes).
- **Client id:** `auth_client_id` in Terraform must equal the GitHub `AUTH_CLIENT_ID`. After changing it, deploy both the backend and the web.
- **Secret changes:** the backend reads the secret only at startup. After a change (including a database password reset), restart it from the control panel.
- **State:** a local, git-ignored file, `terraform/environments/prod/terraform.tfstate`. Only the machine that has it can apply. Keep a private backup: without it, every resource must be imported by hand. It holds the `secret:read` token, the GHCR token, the Loki credentials and the Slack webhook URL in plain text. `secret:read` covers every secret in the DigitalOcean team.
- **GHCR token:** it must stay valid, because instances pull with it again when they restart.
- **Plans after a deploy:** DigitalOcean returns secrets encrypted, so a plan may show a change on them in the backend while its spec is not ignored. Review the plan after the first workflow deploy before applying.
- **Connections:** the smallest database allows 22; each backend instance opens up to 10, twice that during a deploy. Use a larger `size` before raising `instance_count`.
- **Backend cannot reach the database** (`failed to ping db: context deadline exceeded`): check that the app is still in the VPC (control panel: app > Networking > Private Network). If no VPC is shown, select it again with **Edit network**, which redeploys the app; `tf apply` does not repair this. A `doctl` older than 2.7.0 may drop the VPC when it updates the app, so check `doctl version` before running `deploy/do-app-deploy.sh` by hand. The firewall trusts the whole VPC range. If DigitalOcean does not match the backend app against it, add the app's private address (control panel: app > Networking > Private IP) to `allowed_cidrs` of the `database` module, as `<ip>/32`.
- **Deleting the VPC:** it must be empty first, so a `destroy` may need a second run.
- **Login domain:** `VITE_AUTH_API_HOSTNAME` is not set, so WorkOS's default domain is used. Production needs a custom one (see `web/src/shared/config/env.ts`).

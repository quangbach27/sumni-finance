#!/usr/bin/env bash
# Deploy the backend or the web DigitalOcean app and wait for the result. The live app spec is
# fetched, edited and sent back, so everything else in the app stays as Terraform created it.
# Usage: deploy/do-app-deploy.sh backend|web
#
# Env: DO_APP_ID (of the app being deployed), AUTH_CLIENT_ID, TAG (image tag, backend only) and
# BRANCH (branch to build, web only). In CI, the first two are variables of the GitHub environment
# and the last two are inputs of the workflow.
# Needs an authenticated doctl (2.20.0 or later: old versions silently drop spec fields they do not
# know, such as vpc), and jq. The spec holds (encrypted) secrets: never print it.
set -euo pipefail

COMPONENT="${1:-}"
: "${DO_APP_ID:?is required (GitHub environment variable DO_BACKEND_APP_ID or DO_WEB_APP_ID)}"
: "${AUTH_CLIENT_ID:?is required (GitHub environment variable AUTH_CLIENT_ID)}"

# Sets env var $key on the component named $name; fails if either is missing from the spec.
JQ_SET_ENV='
  def set_env($key; $value):
    if any(.envs[]?; .key == $key)
    then .envs |= map(if .key == $key then .value = $value else . end)
    else error("env var \($key) is not in the app spec") end;
  def component($name; f):
    if any(.[]?; .name == $name)
    then map(if .name == $name then f else . end)
    else error("component \($name) is not in the app spec") end;
  # Without its VPC the backend cannot reach the database.
  def require_vpc:
    if (.vpc.id // "") != "" then .
    else error("no vpc in the app spec: doctl is too old (use 2.20.0 or later), or the app is detached from its VPC (control panel: app > Networking > Edit network)") end;
'

UPDATE_ARGS=(--wait)
case "$COMPONENT" in
  backend)
    : "${TAG:?is required (the tag input of the Deploy DO Backend workflow)}"
    FILTER='require_vpc | .services |= component("backend"; .image.tag = $tag | set_env("AUTH_CLIENT_ID"; $client_id))'
    ;;
  web)
    : "${BRANCH:?is required (the branch input of the Deploy DO Web workflow)}"
    FILTER='.static_sites |= component("web"; .github.branch = $branch | set_env("VITE_AUTH_CLIENT_ID"; $client_id))'
    # Build the latest commit of the branch.
    UPDATE_ARGS+=(--update-sources)
    ;;
  *)
    echo "usage: $0 backend|web" >&2
    exit 2
    ;;
esac

SPEC_FILE="$(mktemp)"
trap 'rm -f "$SPEC_FILE"' EXIT
chmod 600 "$SPEC_FILE"

doctl apps spec get "$DO_APP_ID" --format json |
  jq --arg tag "${TAG:-}" --arg branch "${BRANCH:-}" --arg client_id "$AUTH_CLIENT_ID" "$JQ_SET_ENV $FILTER" > "$SPEC_FILE"

doctl apps update "$DO_APP_ID" --spec "$SPEC_FILE" "${UPDATE_ARGS[@]}" --format ID,DefaultIngress,Updated

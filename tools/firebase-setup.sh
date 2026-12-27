#!/usr/bin/env bash
# One-time Google Cloud setup so GitHub can publish the site to Firebase Hosting.
# Keyless: GitHub proves who it is with a short-lived token (Workload Identity Federation).
# No password, key or token is created, stored or printed.
#
# Run once in Google Cloud Shell (https://shell.cloud.google.com), signed in as a project Owner:
#   curl -fsSL https://raw.githubusercontent.com/yosupovariel-dot/Smells-great/claude/fragrance-shop-website-7pzope/tools/firebase-setup.sh | bash
# Safe to run again. To pick the project yourself:  ... | P=my-project-id bash
set -euo pipefail

REPO=yosupovariel-dot/Smells-great
REPO_ID=1436426922                       # GitHub's fixed number for the repository (survives renames)
BRANCHES=(main claude/fragrance-shop-website-7pzope)
SA_NAME=github-deploy                    # the robot account GitHub acts as: Hosting only
POOL=github
PROVIDER=github

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
die() { printf '\n\033[31mSTOPPED: %s\033[0m\n' "$*" >&2; exit 1; }
retry() {  # new accounts take a few seconds to appear everywhere
  local i log; log=$(mktemp)
  for i in 1 2 3 4 5 6; do "$@" >/dev/null 2>"$log" && { rm -f "$log"; return 0; }; sleep $((i * 5)); done
  cat "$log" >&2; rm -f "$log"; return 1
}

command -v gcloud >/dev/null || die "Run this in Google Cloud Shell: https://shell.cloud.google.com"
ACCOUNT=$(gcloud config get-value account 2>/dev/null || true)
[ -n "$ACCOUNT" ] || die "Not signed in. Open https://shell.cloud.google.com and run it again."

# 1. Find the Firebase project
P=${P:-}
if [ -z "$P" ]; then
  mapfile -t FOUND < <(gcloud projects list --format='value(projectId)' --filter='projectId:say-boutique* OR name:say-boutique*' 2>/dev/null)
  if [ "${#FOUND[@]}" -ne 1 ]; then
    gcloud projects list --format='table(projectId,name)' || true
    die "Could not pick the project by itself (found ${#FOUND[@]}). Run again with the id from the list:  curl ... | P=<projectId> bash"
  fi
  P=${FOUND[0]}
fi
N=$(gcloud projects describe "$P" --format='value(projectNumber)' 2>/dev/null) || die "No access to project $P with $ACCOUNT."
say "Project: $P  ·  account: $ACCOUNT"

OWNERS=$(gcloud projects get-iam-policy "$P" --flatten='bindings[].members' --filter='bindings.role=roles/owner' --format='value(bindings.members)' 2>/dev/null || true)
printf '%s\n' "$OWNERS" | grep -Fxq "user:$ACCOUNT" || die "$ACCOUNT needs the Owner role on $P (Firebase console > Project settings > Users and permissions)."

# 2. Services
say "1/5 Turning on the services Hosting needs…"
gcloud services enable firebasehosting.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com serviceusage.googleapis.com --project "$P" >/dev/null

# 3. Robot account with the smallest roles that can publish the site
say "2/5 Creating the GitHub publishing account (Hosting only, no keys)…"
SA="$SA_NAME@$P.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" --project "$P" >/dev/null 2>&1 \
  || gcloud iam service-accounts create "$SA_NAME" --project "$P" --display-name="GitHub publish (Hosting only)" \
       --description="Used only by GitHub Actions in $REPO to publish the website. Keyless." >/dev/null
for ROLE in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  retry gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role="$ROLE" --condition=None --quiet
done

# 4. Trust only this GitHub repository, and only its publishing branches
say "3/5 Trusting only $REPO (branches: ${BRANCHES[*]})…"
REFS=""; for B in "${BRANCHES[@]}"; do REFS+="${REFS:+ || }assertion.ref=='refs/heads/$B'"; done
COND="assertion.repository_id=='$REPO_ID' && ($REFS)"
MAP="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.repository=assertion.repository,attribute.ref=assertion.ref"
gcloud iam workload-identity-pools describe "$POOL" --project "$P" --location=global >/dev/null 2>&1 \
  || gcloud iam workload-identity-pools create "$POOL" --project "$P" --location=global --display-name="GitHub Actions" >/dev/null
if gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$P" --location=global --workload-identity-pool="$POOL" >/dev/null 2>&1; then
  gcloud iam workload-identity-pools providers update-oidc "$PROVIDER" --project "$P" --location=global --workload-identity-pool="$POOL" \
    --attribute-mapping="$MAP" --attribute-condition="$COND" >/dev/null
else
  gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --project "$P" --location=global --workload-identity-pool="$POOL" \
    --display-name="GitHub" --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="$MAP" --attribute-condition="$COND" >/dev/null
fi
MEMBER="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/$REPO_ID"
say "4/5 Letting that repository act as the publishing account…"
retry gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$P" --role=roles/iam.workloadIdentityUser --member="$MEMBER" --quiet

# 5. Hosting site
say "5/5 Making sure the Hosting site exists…"
TOKEN=$(gcloud auth print-access-token)
API="https://firebasehosting.googleapis.com/v1beta1/projects/$P/sites"
hdr=(-H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $P")
SITE=$(curl -fsS "${hdr[@]}" "$API" | python3 -c 'import sys,json; s=json.load(sys.stdin).get("sites",[]); d=[x for x in s if x.get("type")=="DEFAULT_SITE"] or s; print(d[0]["name"].split("/")[-1] if d else "")')
if [ -z "$SITE" ]; then
  for TRY in "$P" "$P-shop"; do
    if curl -fsS "${hdr[@]}" -H "Content-Type: application/json" -X POST -d '{}' "$API?siteId=$TRY" >/dev/null 2>&1; then SITE=$TRY; break; fi
  done
  [ -n "$SITE" ] || die "Could not create the Hosting site. Open Firebase console > Hosting > Get started once, then run this again."
fi
unset TOKEN hdr

say "DONE. Nothing secret was created. Copy the next line and send it to Claude:"
echo "SAY-FIREBASE project=$P number=$N site=$SITE"

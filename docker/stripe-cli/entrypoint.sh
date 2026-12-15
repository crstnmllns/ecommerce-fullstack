#!/bin/sh
set -eu

secret_file="${STRIPE_WEBHOOK_SECRET_FILE:-/run/stripe/webhook-secret}"
mkdir -p "$(dirname "$secret_file")"

secret="$(stripe listen --print-secret --api-key "$STRIPE_API_KEY" --skip-update)"
case "$secret" in
  whsec_*) ;;
  *)
    echo "Stripe CLI did not return a valid webhook signing secret." >&2
    exit 1
    ;;
esac

printf '%s' "$secret" > "$secret_file"

exec stripe listen \
  --api-key "$STRIPE_API_KEY" \
  --forward-to "$STRIPE_FORWARD_URL" \
  --events "$STRIPE_EVENTS" \
  --skip-update

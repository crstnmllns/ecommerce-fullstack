#!/bin/sh
set -eu

secret_file="${STRIPE_WEBHOOK_SECRET_FILE:-}"

if [ -z "${STRIPE_WEBHOOK_SECRET:-}" ]; then
  if [ -z "$secret_file" ]; then
    echo "STRIPE_WEBHOOK_SECRET_FILE is required." >&2
    exit 1
  fi

  attempts=0
  while [ ! -s "$secret_file" ]; do
    attempts=$((attempts + 1))
    if [ "$attempts" -ge 60 ]; then
      echo "Timed out waiting for the Stripe webhook secret." >&2
      exit 1
    fi
    sleep 1
  done

  export STRIPE_WEBHOOK_SECRET="$(cat "$secret_file")"
fi

exec "$@"

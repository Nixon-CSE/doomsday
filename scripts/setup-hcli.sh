#!/usr/bin/env bash
# Sets the Hedera testnet operator for hcli (Hiero CLI) from .env.
# The key is read from .env and stored encrypted by hcli (~/.hiero-cli).
# It is never printed. Run from the repo root after filling .env:
#   bash scripts/setup-hcli.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then echo "No .env. Run: cp .env.example .env, then fill it in."; exit 1; fi
set -a; . ./.env; set +a

if [[ -z "${HEDERA_ACCOUNT_ID:-}" || "$HEDERA_ACCOUNT_ID" == *x* ]]; then
  echo "HEDERA_ACCOUNT_ID is not set in .env"; exit 1
fi
if [[ -z "${HEDERA_PRIVATE_KEY_HEX:-}" ]]; then
  echo "HEDERA_PRIVATE_KEY_HEX is not set in .env"; exit 1
fi

key="${HEDERA_PRIVATE_KEY_HEX#0x}"
hcli network use --global testnet >/dev/null
hcli network set-operator --operator "${HEDERA_ACCOUNT_ID}:${key}" --key-manager local_encrypted >/dev/null
echo "hcli operator set for ${HEDERA_ACCOUNT_ID} on testnet."
hcli account balance --account "${HEDERA_ACCOUNT_ID}" 2>/dev/null || echo "(balance check: run 'hcli account balance --account ${HEDERA_ACCOUNT_ID}')"

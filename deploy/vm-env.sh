#!/usr/bin/env bash
# Builds the server's .env from yours: only the variables its five services read (Herald, the
# Tribunal, the Variants, the keeper, the Dawn attester). An allowlist, not a denylist, so a key added
# later stays off the server by default. The operator key, the drill publisher's key and the
# Bloxchain keys never leave your machine. The Dawn attester's key may go: it can only sign "the Clock
# is at Dawn", owns nothing and holds no role on any account (DECISIONS 029).
#
# A line `SERVER_<NAME>=...` in your .env replaces <NAME> on the server, for allowlisted names only.
# That keeps the server's model keys apart from the ones your tests use: free tiers are per key, and
# testing once spent the live judge A's daily Gemini quota (integration audit I-1).
#
#   bash deploy/vm-env.sh > /tmp/doomsday-vm.env      # then scp it to the VM (deploy/README.md)
set -euo pipefail
cd "$(dirname "$0")/.."

ALLOW='^(HERALD_(ACCOUNT_ID|PRIVATE_KEY_HEX|EVM_ADDRESS|PORT|PRICE_TINYBARS|MAX_PRICE_TINYBARS)'\
'|MIRAGE_EVM_ADDRESS'\
'|JUDGE_[ABC]_(ACCOUNT_ID|PRIVATE_KEY_HEX|EVM_ADDRESS)'\
'|VARIANT_(ALPHA|BETA|GAMMA|DELTA|EPSILON)_(ACCOUNT_ID|PRIVATE_KEY_HEX|EVM_ADDRESS)'\
'|GEMINI_API_KEY|GROQ_API_KEY|NVIDIA_API_KEY'\
'|DAWN_ATTESTER_PRIVATE_KEY'\
'|HEDERA_MIRROR|HEDERA_JSON_RPC|X402_FACILITATOR_URL|VARIANT_INTERVAL_MS|TRIBUNAL_POLL_MS|KEEPER_[A-Z_]+|OLLAMA_URL)='

umask 077
echo "# Doomsday server env, built by deploy/vm-env.sh on $(date -u +%Y-%m-%dT%H:%MZ). Services only."
# Overrides first, then every allowlisted line whose name an override hasn't already taken.
awk -F= 'NR == FNR { taken[$1] = 1; print; next } !($1 in taken)' \
  <(cat .env .env.accounts | sed -n 's/^SERVER_//p' | grep -E "$ALLOW" | sort -u) \
  <(cat .env .env.accounts | grep -E "$ALLOW" | sort -u)

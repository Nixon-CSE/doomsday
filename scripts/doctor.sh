#!/usr/bin/env bash
# Checks a machine is ready to work on Doomsday: tools, versions, built ABIs, which keys are present
# for which work (names only, never values), and that the network and the live server answer.
#
#   npm run doctor
set -uo pipefail
cd "$(dirname "$0")/.."

ok() { printf '  ok    %s\n' "$*"; }
warn() { printf '  warn  %s\n' "$*"; }
bad() { printf '  FAIL  %s\n' "$*"; failed=1; }
failed=0

echo "tools"
if node -e 'const [a,b,c]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&(b>23||(b===23&&c>=4)))?0:1)' 2>/dev/null; then
  ok "node $(node -v)"
else
  bad "node $(node -v 2>/dev/null || echo missing): need 22.23.4 or newer (nvm install 22.23.5 && nvm use)"
fi
[ -d node_modules ] && ok "npm dependencies installed" || bad "run npm ci"
command -v forge >/dev/null && ok "$(forge --version | head -1)" || bad "foundry missing (curl -L https://foundry.paradigm.xyz | bash && foundryup)"
[ -f contracts/out/DoomsdayClock.sol/DoomsdayClock.json ] && ok "contract ABIs built" || bad "build the ABIs (README: forge install ... && forge build)"
if command -v ollama >/dev/null && curl -fs http://127.0.0.1:11434/api/version >/dev/null; then
  # Read the list once: under pipefail, `grep -q` closing the pipe early would fail it.
  models=$(ollama list | awk '/^qwen2.5/{print $1}' | tr '\n' ' ')
  [ -n "$models" ] && ok "ollama with $models" || warn "ollama runs but has no qwen2.5 model (ollama pull qwen2.5:7b)"
else
  warn "ollama not running: judge C and Epsilon need it locally (the server has its own)"
fi

echo "keys in .env / .env.accounts (names only)"
if [ -f .env ]; then
  # GNU stat first; macOS stat falls back.
  [ "$(stat -c %a .env 2>/dev/null || stat -f %Lp .env)" = "600" ] && ok ".env is mode 600" || warn ".env should be mode 600 (chmod 600 .env .env.accounts)"
else
  bad "no .env: copy .env.example and fill it in"
fi
names=$(cat .env .env.accounts 2>/dev/null | grep -oE '^[A-Z0-9_]+=' | tr -d = | sort -u)
has() { for n in "$@"; do echo "$names" | grep -qx "$n" || return 1; done; }
check() { local what=$1; shift; has "$@" && ok "$what" || warn "$what: missing $(for n in "$@"; do echo "$names" | grep -qx "$n" || printf '%s ' "$n"; done)"; }
check "models (agents, judges, live tests)" GEMINI_API_KEY GROQ_API_KEY
check "agents" VARIANT_ALPHA_PRIVATE_KEY_HEX VARIANT_BETA_PRIVATE_KEY_HEX VARIANT_GAMMA_PRIVATE_KEY_HEX VARIANT_DELTA_PRIVATE_KEY_HEX VARIANT_EPSILON_PRIVATE_KEY_HEX
check "judges" JUDGE_A_PRIVATE_KEY_HEX JUDGE_B_PRIVATE_KEY_HEX JUDGE_C_PRIVATE_KEY_HEX
check "Herald and the keeper" HERALD_ACCOUNT_ID HERALD_PRIVATE_KEY_HEX MIRAGE_EVM_ADDRESS
check "drills and operations (operator, drill publisher)" HEDERA_ACCOUNT_ID HEDERA_PRIVATE_KEY_HEX MIRAGE_PRIVATE_KEY_HEX
check "the Bloxchain port (Base Sepolia)" BLOX_BROADCASTER_PRIVATE_KEY BLOX_ACCOUNT_ADDRESS

echo "network"
curl -fs -m 10 https://testnet.mirrornode.hedera.com/api/v1/network/exchangerate >/dev/null && ok "Hedera testnet mirror node" || bad "mirror node unreachable"
curl -fs -m 10 https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health >/dev/null && ok "live Herald on the server" || warn "live Herald not answering (is the VM stopped?)"

echo "claude code"
if command -v claude >/dev/null; then
  servers=$(claude mcp list 2>/dev/null)
  for s in hedera-docs bloxchain-docs; do echo "$servers" | grep -q "^$s" && ok "MCP $s" || warn "MCP $s not added (docs/SETUP.md)"; done
else
  warn "claude code not found"
fi

[ "$failed" = 0 ] && echo "ready" || { echo "not ready: fix the FAIL lines"; exit 1; }

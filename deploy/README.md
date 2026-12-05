# Always-on hosting (PHASES 5.5)

One small Azure VM runs everything that has to stay up while judges look:
- **Herald**, the paid news feed, served over HTTPS with Caddy and a Let's Encrypt certificate;
- the **Tribunal**, the **Variants** and the **keeper**, as systemd services that restart themselves;
- **Ollama** serving `qwen2.5:3b` for judge C and Epsilon (DECISIONS 020).

Nexus, the dashboard, doesn't need the VM: it's a static site that reads the mirror node.

## 1. Create the VM (from your machine)

```bash
az login
LOCATION=centralindia bash deploy/create-vm.sh     # prints the IP and the DNS name
```

The VM is a Standard_B2s (2 vCPU, 4 GB) running Ubuntu 24.04. SSH is by key only (`~/.ssh/doomsday_azure`), and only ports 22, 80 and 443 are open.

## 2. Copy only the keys the server needs (never through git)

```bash
VM=azureuser@<dns name>
bash deploy/vm-env.sh > /tmp/doomsday-vm.env        # an allowlist of what the four services read
scp -i ~/.ssh/doomsday_azure /tmp/doomsday-vm.env $VM:~/.env && rm -P /tmp/doomsday-vm.env
scp -i ~/.ssh/doomsday_azure deploy/setup.sh $VM:~
```

**The server's own model keys:** put a line `SERVER_GEMINI_API_KEY=…` (or `SERVER_GROQ_API_KEY=…`) in your `.env`. The server then gets that value as `GEMINI_API_KEY`, while your tests keep using yours, so testing can't spend the live judges' free quota (integration audit I-1).

**Never on the server:** the operator key (it owns the contracts and the treasury), the drill publisher's key, and the Bloxchain keys. The setup script refuses to start if `.env` holds any of them. It moves `.env` into `/opt/doomsday`, owned by the service user and mode 600.

## 3. Set it up

```bash
ssh -i ~/.ssh/doomsday_azure $VM 'sudo DOMAIN=<dns name> bash ~/setup.sh'
```

The setup script clones `main` from GitHub, installs Node 22, Foundry (for the contract ABIs), Ollama and Caddy, then starts the four services. Run it again to deploy a new commit.

## Check and operate

```bash
curl https://<dns name>/health                       # {"ok":true,"latestSeq":…}
ssh ... 'systemctl status doomsday-*'                # all four active
ssh ... 'journalctl -u doomsday-tribunal -f'         # one service's log
```

**Before a drill campaign, top up the role accounts from your machine** (`npm run topup`). The agents pay gas for every trade, and Herald pays for anchors and the keeper's pokes.

**What runs here and what doesn't.**
- RSS is on, so the agents react to real headlines all day.
- Drills are still started from your machine (`npm run drill:*`); they post to this Herald through `HERALD_URL`.

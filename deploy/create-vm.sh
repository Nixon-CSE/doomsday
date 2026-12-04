#!/usr/bin/env bash
# Creates the always-on VM on Azure: Ubuntu 24.04, a Standard_B2s (2 vCPU, 4 GB) by default,
# SSH by key only, and only 22, 80 and 443 open. Run from your machine after `az login`.
#
#   LOCATION=centralindia bash deploy/create-vm.sh
set -euo pipefail

LOCATION=${LOCATION:-centralindia}
SIZE=${SIZE:-Standard_B2s}
GROUP=${GROUP:-doomsday-rg}
NAME=${NAME:-doomsday-vm}
KEY=${KEY:-$HOME/.ssh/doomsday_azure.pub}
LABEL=${LABEL:-doomsday-$(openssl rand -hex 3)}

az group create --name "$GROUP" --location "$LOCATION" --output none
az vm create \
  --resource-group "$GROUP" \
  --name "$NAME" \
  --image Ubuntu2404 \
  --size "$SIZE" \
  --admin-username azureuser \
  --ssh-key-values "$KEY" \
  --public-ip-sku Standard \
  --public-ip-address-dns-name "$LABEL" \
  --os-disk-size-gb 64 \
  --output none
# 22 is open by default; Caddy needs 80 for the certificate and 443 to serve Herald.
az vm open-port --resource-group "$GROUP" --name "$NAME" --port 80,443 --priority 900 --output none

az vm show --resource-group "$GROUP" --name "$NAME" --show-details \
  --query "{ip: publicIps, dns: fqdns, size: hardwareProfile.vmSize}" --output table

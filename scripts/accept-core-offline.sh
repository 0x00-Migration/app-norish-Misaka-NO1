#!/bin/sh
set -eu
cd /opt/acdev/norish
# Only the VM's application user is blocked; loopback and the root-owned device relay remain.
nft add table inet norish_offline_acceptance
trap 'nft delete table inet norish_offline_acceptance' EXIT HUP INT TERM
nft 'add chain inet norish_offline_acceptance output { type filter hook output priority -10; policy accept; }'
nft 'add rule inet norish_offline_acceptance output meta skuid 1000 oifname != "lo" reject'
mkdir -p /opt/acdev/norish/evidence
chown dopame:dopame /opt/acdev/norish/evidence
runuser -u dopame -- env NORISH_OFFLINE_ACCEPTANCE=1 NORISH_EVIDENCE_DIR=/opt/acdev/norish/evidence /opt/acdev/guest-cli-matched.sh test e2e/core-offline.e2e.ts --desktop dopame --timeout 180000 --workers 1 --bail

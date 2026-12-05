#!/bin/sh
set -eu
uid=$(id -u norish-ci-accept)
test "$uid" = 1003
if pgrep -u "$uid" >/dev/null; then echo 'Test account busy'; exit 1; fi
nft add table inet norish_core_two_rounds
trap 'nft delete table inet norish_core_two_rounds' EXIT HUP INT TERM
nft 'add chain inet norish_core_two_rounds output { type filter hook output priority -10; policy accept; }'
nft add rule inet norish_core_two_rounds output meta skuid "$uid" oifname != lo reject
for round in 1 2; do
 run=$(mktemp -d /home/norish-ci-accept/core-rounds-XXXXXX)
 mkdir -p "$run/data/acde/packages" "$run/config" "$run/cache" "$run/harness"
 ln -s /home/norish-ci-accept/.local/share/acde/packages/norish-dopame "$run/data/acde/packages/norish-dopame"
 chown -R norish-ci-accept:norish-ci-accept "$run"
 echo "CORE_ROUND_$round START"
 runuser -u norish-ci-accept -- env HOME=/home/norish-ci-accept XDG_DATA_HOME="$run/data" XDG_CONFIG_HOME="$run/config" XDG_CACHE_HOME="$run/cache" XDG_RUNTIME_DIR="/run/user/$uid" NORISH_INSTALLED_HARNESS="$run/harness" LANG=en_US.UTF-8 PATH=/opt/acdev/ci-tools/node_modules/@oven/bun-linux-x64/bin:/opt/acdev/matched-tools/bin:/usr/bin:/bin ACDEV_RUNTIME=/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev NORISH_INSTALLED_ACCEPTANCE=1 NORISH_OFFLINE_ACCEPTANCE=1 NORISH_CORE_ROUND="$round" NORISH_EVIDENCE_DIR="/home/norish-ci-accept/evidence-core-two-rounds-paced/round-$round" bun /opt/acdev/norish-clean-ci/scripts/verify-core-two-rounds.mjs
done

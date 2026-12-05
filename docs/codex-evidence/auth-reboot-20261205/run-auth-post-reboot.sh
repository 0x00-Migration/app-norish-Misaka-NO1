#!/bin/sh
set -eu
uid=$(id -u norish-ci-accept)
nft add table inet norish_ci_download_acceptance
trap 'nft delete table inet norish_ci_download_acceptance' EXIT HUP INT TERM
nft 'add chain inet norish_ci_download_acceptance output { type filter hook output priority -10; policy accept; }'
nft add rule inet norish_ci_download_acceptance output meta skuid "$uid" oifname != lo reject
run=$(mktemp -d /home/norish-ci-accept/acceptance-XXXXXX)
mkdir -p "$run/data/acde/packages" "$run/config" "$run/cache" "$run/harness"
ln -s /home/norish-ci-accept/.local/share/acde/packages/norish-dopame "$run/data/acde/packages/norish-dopame"
chown -R norish-ci-accept:norish-ci-accept "$run"
runuser -u norish-ci-accept -- env HOME=/home/norish-ci-accept XDG_DATA_HOME="$run/data" XDG_CONFIG_HOME="$run/config" XDG_CACHE_HOME="$run/cache" NORISH_INSTALLED_HARNESS="$run/harness" XDG_RUNTIME_DIR="/run/user/$uid" LANG=en_US.UTF-8 PATH=/opt/acdev/ci-tools/node_modules/@oven/bun-linux-x64/bin:/opt/acdev/matched-tools/bin:/usr/bin:/bin ACDEV_RUNTIME=/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev NORISH_INSTALLED_ACCEPTANCE=1 NORISH_INSTALLED_EXTRAS=1 NORISH_OFFLINE_ACCEPTANCE=1 NORISH_EVIDENCE_DIR=/home/norish-ci-accept/evidence-post-reboot-20261205-paced bun /opt/acdev/norish-clean-ci/scripts/probe-auth-post-reboot.mjs

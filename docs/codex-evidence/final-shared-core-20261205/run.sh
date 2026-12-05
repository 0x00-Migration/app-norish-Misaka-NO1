#!/bin/sh
set -eu
uid=$(id -u norish-ci-accept)
test "$uid" = 1003
if pgrep -u "$uid" >/dev/null; then echo 'Test account busy'; exit 1; fi
dev=$(cat /tmp/norish-auth-dev-path)
test "$(cat "$dev/candidate/backend/runtime/norish/apps/web/.next/BUILD_ID")" = xJ8PsVWskQ8KB7bKFWTz8
nft add table inet norish_final_shared_review
trap 'nft delete table inet norish_final_shared_review' EXIT HUP INT TERM
nft 'add chain inet norish_final_shared_review output { type filter hook output priority -10; policy accept; }'
nft add rule inet norish_final_shared_review output meta skuid "$uid" oifname != lo reject
run=$(mktemp -d /home/norish-ci-accept/shared-final-XXXXXX)
mkdir -p "$run/data/acde/packages" "$run/config" "$run/cache" "$run/harness" /home/norish-ci-accept/evidence-final-shared-fixed
ln -s "$dev/candidate" "$run/data/acde/packages/norish-dopame"
chown -R norish-ci-accept:norish-ci-accept "$run" /home/norish-ci-accept/evidence-final-shared-fixed
runuser -u norish-ci-accept -- env HOME=/home/norish-ci-accept XDG_DATA_HOME="$run/data" XDG_CONFIG_HOME="$run/config" XDG_CACHE_HOME="$run/cache" XDG_RUNTIME_DIR="/run/user/$uid" NORISH_INSTALLED_HARNESS="$run/harness" LANG=en_US.UTF-8 PATH=/opt/acdev/ci-tools/node_modules/@oven/bun-linux-x64/bin:/opt/acdev/matched-tools/bin:/usr/bin:/bin ACDEV_RUNTIME=/opt/acdev/matched-tools/versions/1.2.3/libexec/acdev NORISH_INSTALLED_ACCEPTANCE=1 NORISH_OFFLINE_ACCEPTANCE=1 NORISH_EVIDENCE_DIR=/home/norish-ci-accept/evidence-final-shared-fixed bun /opt/acdev/norish-clean-ci/scripts/shared-core-review.mjs

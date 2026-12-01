#!/bin/sh
# Serialize the existing Node orchestrator. flock releases on success, failure,
# termination and crashes; a previous interrupted run cannot leave a stale lock.
set -eu
test "$#" -eq 2 || { echo 'usage: run-social-media-sync.sh EXISTING_ASSETS_DIR HTTPS_BASE' >&2; exit 64; }
destination=$(realpath -e -- "$1")
test -d "$destination"
script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec flock --nonblock --conflict-exit-code 75 "$destination/.cdc-media-sync.lock" node "$script_dir/sync-social-media.mjs" "$destination" "$2"

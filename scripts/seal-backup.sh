#!/usr/bin/env bash
# Linux operator tool. The source must be a complete, quiescent recovery point.
set -euo pipefail
umask 077
if [[ $# != 3 ]]; then
  echo "Usage: bash scripts/seal-backup.sh STAGING_DIR AGE_PUBLIC_RECIPIENT OUTPUT.tar.age" >&2
  exit 2
fi
source_dir=$(realpath -e -- "$1")
recipient=$2
output_dir=$(realpath -e -- "$(dirname -- "$3")")
output=$output_dir/$(basename -- "$3")
[[ "$recipient" == age1* && "$output" == *.tar.age && ! -e "$output" ]]
[[ -s "$source_dir/database.dump" && -s "$source_dir/snapshot.json" && -d "$source_dir/storage" ]]
[[ "$output_dir" != "$source_dir" && "$output_dir" != "$source_dir/"* ]]
# A recovery set consists solely of regular files and directories.
if [[ -n "$(find "$source_dir" ! -type f ! -type d -print -quit)" ]]; then
  echo "Unexpected non-regular entry in backup staging directory" >&2
  exit 1
fi
partial=$(mktemp -- "$output_dir/.fakturas-sealed.XXXXXXXX")
trap 'rm -f -- "$partial"' EXIT
tar -C "$source_dir" -cf - database.dump snapshot.json storage | age -r "$recipient" > "$partial"
# Publish only when tar and age both succeed. An existing recovery point wins.
ln -- "$partial" "$output"
sha256sum -- "$output"

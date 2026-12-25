#!/usr/bin/env bash
#
# Runs the specs mounted at /opt/recorder/e2e and writes one .mp4 per spec to /output.
set -euo pipefail

output_dir="${E2E_OUTPUT_DIR:-/output}"
results_dir=/tmp/recorder-results

rm -rf "${results_dir}"
mkdir -p "${output_dir}"

status=0
npx playwright test "$@" || status=$?

while IFS= read -r -d '' video; do
  # Playwright names the directory <spec file>-<hash>-<test title>; keep the spec file part.
  name="$(basename "$(dirname "${video}")" | sed -E 's/-[0-9a-f]{5}-.*$//')"
  ffmpeg -nostdin -y -loglevel error -i "${video}" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart \
    "${output_dir}/${name}.mp4"
  echo "Video: ${output_dir}/${name}.mp4"
done < <(find "${results_dir}" -name '*.webm' -print0)

exit "${status}"

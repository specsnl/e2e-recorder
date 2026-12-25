#!/usr/bin/env bash
#
# Runs the specs mounted at /opt/recorder/e2e and writes every recorded video to /output as .mp4.
set -euo pipefail

output_dir="${E2E_OUTPUT_DIR:-/output}"
results_dir=/tmp/recorder-results

rm -rf "${results_dir}"
mkdir -p "${output_dir}"

status=0
npx playwright test "$@" || status=$?

while IFS= read -r -d '' video; do
  # Playwright writes <spec file>-<test title>/video.webm, plus video-1.webm and so on for every extra page the
  # test opens. It shortens a long directory name and puts a hash in it: keep that, only the hash makes it unique.
  name="${video#"${results_dir}/"}"
  name="${name%.webm}"
  name="${name%/video}"
  name="${name//\//_}"
  ffmpeg -nostdin -y -loglevel error -i "${video}" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart \
    "${output_dir}/${name}.mp4"
  echo "Video: ${output_dir}/${name}.mp4"
done < <(find "${results_dir}" -name '*.webm' -print0)

exit "${status}"

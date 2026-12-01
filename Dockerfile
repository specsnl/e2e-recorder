# syntax=docker/dockerfile:1
# check=error=true

# Keep the image tag and the @playwright/test version in recorder/package.json identical.
# Playwright images: https://mcr.microsoft.com/en-us/artifact/mar/playwright/tags
FROM mcr.microsoft.com/playwright:v1.49.1-noble

ENV HOME=/tmp \
    CI=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# ffmpeg converts the recorded .webm files to .mp4
# hadolint ignore=DL3008
RUN apt-get update \
    && apt-get install --no-install-recommends --yes ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/recorder

COPY recorder/package.json recorder/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY recorder/playwright.config.ts recorder/recorder.ts recorder/record.sh ./
RUN chmod +x record.sh

# A project mounts its specs at /opt/recorder/e2e (so they resolve @playwright/test and the
# '../recorder' helpers from this image) and an output directory at /output.
ENTRYPOINT ["/opt/recorder/record.sh"]

# E2E Recorder

[![Build Images](https://github.com/specsnl/e2e-recorder/actions/workflows/main.yml/badge.svg)](https://github.com/specsnl/e2e-recorder/actions/workflows/main.yml)

A Docker image that runs [Playwright](https://playwright.dev) end-to-end scenarios and records each one as an `.mp4` video.
The image holds the shared setup (browsers, ffmpeg, a Playwright config with video on); a project only keeps its own
scenarios and test data.

```sh
docker pull ghcr.io/specsnl/e2e-recorder:latest
```

## Usage

A project keeps its scenarios in an `e2e/` folder (`*.spec.ts`, importing `@playwright/test`) and runs the image:

```sh
docker run --rm \
  --user "$(id -u):$(id -g)" \
  --network <compose network of the app> \
  --env E2E_BASE_URL=http://app.local \
  --env E2E_HOST_MAP=app.local=nginx \
  --volume "$(pwd)/e2e:/opt/recorder/e2e" \
  --volume "$(pwd)/e2e/output:/output" \
  ghcr.io/specsnl/e2e-recorder:latest [playwright test arguments, i.e. a spec file]
```

Every test gets its own `.mp4` in `/output`, and a rerun gives the same file names. The exit code is the one of
Playwright.

- The name is `<spec file>-<test title>.mp4`, for example `orders-first-scenario.mp4`. For a spec file in a
  subdirectory it starts with that directory.
- Playwright shortens a long name and puts a hash in it to keep it unique, for example
  `orders-an-administrator-ca-165e3-er-for-an-existing-customer.mp4`.
- Every extra page or popup of a test gets its own video: `orders-first-scenario_video-1.mp4`, `_video-2` and so on.
  Pages in a context the test creates itself with `browser.newContext()` are not recorded.
- Playwright replaces spaces and punctuation with a `-`. When two names only differ in punctuation, Playwright
  overwrites the first video with the second, so give those tests clearly different titles.

| Mount / variable    | Description                                                                                              | Default  |
|---------------------|----------------------------------------------------------------------------------------------------------|----------|
| `/opt/recorder/e2e` | The project's specs. Mount it here so the specs resolve `@playwright/test`.                              |          |
| `/output`           | Where the `.mp4` files are written.                                                                      |          |
| `E2E_BASE_URL`      | Base URL of the app, required.                                                                           |          |
| `E2E_HOST_MAP`      | Comma separated `host=target` pairs, to keep the URLs the app generates working inside a Docker network. |          |
| `E2E_SLOW_MO_MS`    | Delay between actions, so the video is readable.                                                         | `400`    |
| `E2E_LOCALE`        | Browser locale.                                                                                          | `nl-NL`  |
| `E2E_TIMEOUT_MS`    | Timeout per scenario.                                                                                    | `180000` |

Videos are 1280×720. Playwright does not draw the mouse pointer in its videos, so scenarios import the helpers
from `../recorder` (this repository's `recorder/recorder.ts`):

```ts
import { caption, check, click, expect, highlight, test } from '../recorder';
```

| Helper                     | Description                                                                  |
|----------------------------|------------------------------------------------------------------------------|
| `test`                     | Playwright's `test` with a visible cursor and click ripple in every page.    |
| `click`, `check`           | Glide the cursor to the element first, then click or check it.               |
| `highlight(page, locator)` | Glide the cursor to the element and pulse a red ring around it for a moment. |
| `caption(page, text)`      | Show a narration bar at the bottom of the page.                              |

## Development

The Playwright image tag in the `Dockerfile` and the `@playwright/test` version in `recorder/package.json` must match.

## Task

This project uses [Task](https://taskfile.dev) (a task runner / build tool).

Available tasks for this project:

```sh
* build:               Build the E2E recorder image
* lint:                Apply a Dockerfile linter (https://github.com/hadolint/hadolint)
* shell:               Interactive shell in the E2E recorder image, with the current directory mounted
* md:check:            Check the style of Markdown files with markdownlint
* md:fix:              Fix Markdown style — align tables, then apply autofixable lint rules
* md:fix-tables:       Align table spacing in Markdown files
```

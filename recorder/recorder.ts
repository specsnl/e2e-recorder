/**
 * Helpers for scenarios that are recorded as a video:
 *
 *   import { caption, check, click, expect, highlight, test } from '../recorder';
 *
 * Playwright does not draw the mouse pointer in its videos, so `test` draws a cursor (with a click ripple)
 * into every page. `click`, `check` and `highlight` glide the cursor to the element first.
 */
import { expect, test as base, type Locator, type Page } from '@playwright/test';

export { expect };

function installCursor(): void {
  const install = (): void => {
    if (document.getElementById('e2e-cursor')) {
      return;
    }

    const style = document.createElement('style');
    style.textContent = `
      #e2e-cursor { position: fixed; left: 0; top: 0; width: 28px; height: 28px; z-index: 2147483647;
        pointer-events: none; display: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.45)); }
      .e2e-ripple { position: fixed; z-index: 2147483646; pointer-events: none; width: 14px; height: 14px;
        margin: -7px 0 0 -7px; border-radius: 50%; border: 3px solid #e6007e; animation: e2e-ripple .6s ease-out forwards; }
      @keyframes e2e-ripple { to { transform: scale(4); opacity: 0; } }
    `;
    document.head.appendChild(style);

    const cursor = document.createElement('div');
    cursor.id = 'e2e-cursor';
    cursor.innerHTML =
      '<svg width="28" height="28" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" ' +
      'fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(cursor);

    document.addEventListener(
      'mousemove',
      (event) => {
        cursor.style.display = 'block';
        cursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      },
      true,
    );

    document.addEventListener(
      'mousedown',
      (event) => {
        const ripple = document.createElement('div');
        ripple.className = 'e2e-ripple';
        ripple.style.left = `${event.clientX}px`;
        ripple.style.top = `${event.clientY}px`;
        document.body.appendChild(ripple);
        setTimeout(() => ripple.remove(), 700);
      },
      true,
    );
  };

  if (document.body) {
    install();
  } else {
    document.addEventListener('DOMContentLoaded', install);
  }
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(installCursor);
    await use(page);
  },
});

/** Glides the cursor to the middle of the element. */
export async function moveTo(page: Page, target: Locator, steps = 30): Promise<void> {
  // Centre the element, so it stays clear of the caption bar at the bottom.
  await target.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(200);
  const box = await target.boundingBox();

  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
  }
}

export async function click(page: Page, target: Locator): Promise<void> {
  await moveTo(page, target);
  await page.waitForTimeout(250);
  await target.click();
}

export async function check(page: Page, target: Locator): Promise<void> {
  await moveTo(page, target);
  await page.waitForTimeout(250);
  await target.check();
}

/** Glides the cursor to the element and pulses a ring around it, to draw attention to it. */
export async function highlight(page: Page, target: Locator, durationMs = 2500): Promise<void> {
  await moveTo(page, target);

  const box = await target.boundingBox();

  if (!box) {
    return;
  }

  await page.evaluate(
    ({ x, y, width, height, duration }) => {
      const ring = document.createElement('div');
      ring.setAttribute(
        'style',
        `position:fixed;pointer-events:none;z-index:2147483645;left:${x - 8}px;top:${y - 6}px;` +
          `width:${width + 16}px;height:${height + 12}px;border:4px solid #ff3b30;border-radius:10px;` +
          'box-shadow:0 0 0 6px rgba(255,59,48,.25);',
      );
      ring.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(1.06)', opacity: 0.55 },
          { transform: 'scale(1)', opacity: 1 },
        ],
        { duration: 900, iterations: Infinity },
      );
      document.body.appendChild(ring);
      setTimeout(() => ring.remove(), duration);
    },
    { ...box, duration: durationMs },
  );
  await page.waitForTimeout(durationMs);
}

/** Narrates the recording with a caption bar at the bottom of the page. */
export async function caption(page: Page, text: string, pauseMs = 1200): Promise<void> {
  await page.evaluate((message) => {
    let bar = document.getElementById('e2e-caption');

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'e2e-caption';
      bar.setAttribute(
        'style',
        'position:fixed;pointer-events:none;left:0;right:0;bottom:0;z-index:2147483647;padding:14px 24px;' +
          'background:rgba(20,20,20,.88);color:#fff;font:600 20px/1.3 system-ui,sans-serif;text-align:center;',
      );
      document.body.appendChild(bar);
    }

    bar.textContent = message;
  }, text);
  await page.waitForTimeout(pauseMs);
}

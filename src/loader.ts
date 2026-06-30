/**
 * Shared helper for loading the Redeyed Sentinel client script exactly once
 * per document. SSR-safe: every access to `document` / `window` is guarded.
 */

export const DEFAULT_BASE_URL = 'https://redeyed.com';

/** Marks a script element so we can detect a previous injection. */
const SCRIPT_ATTR = 'data-redeyed-sentinel';

/** Tracks in-flight loads per baseUrl so concurrent components share one load. */
const pending = new Map<string, Promise<void>>();

/**
 * Build the absolute URL to `sentinel.js` for the given base URL.
 * Trailing slashes on the base are normalised away.
 */
export function sentinelScriptUrl(baseUrl: string): string {
  const base = (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  return `${base}/sentinel.js`;
}

/**
 * Inject `{baseUrl}/sentinel.js` once. Returns a promise that resolves when the
 * script has loaded (or immediately if it was already present). Safe to call
 * during SSR — it resolves without doing anything when there is no document.
 */
export function loadSentinelScript(baseUrl: string = DEFAULT_BASE_URL): Promise<void> {
  // Guard against server-side rendering / non-browser environments.
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve();
  }

  const src = sentinelScriptUrl(baseUrl);

  // Already loaded earlier in this session.
  if (pending.has(src)) {
    return pending.get(src)!;
  }

  // A matching script tag is already in the DOM (e.g. added manually).
  const existing = document.querySelector<HTMLScriptElement>(
    `script[${SCRIPT_ATTR}][data-src="${src}"]`,
  );
  if (existing) {
    const ready: Promise<void> =
      existing.dataset.loaded === 'true'
        ? Promise.resolve()
        : new Promise<void>((resolve, reject) => {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener(
              'error',
              () => reject(new Error(`Failed to load Sentinel script: ${src}`)),
              { once: true },
            );
          });
    pending.set(src, ready);
    return ready;
  }

  const ready = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.setAttribute(SCRIPT_ATTR, '');
    script.dataset.src = src;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true },
    );
    script.addEventListener(
      'error',
      () => {
        // Allow a future retry by clearing the cached promise.
        pending.delete(src);
        reject(new Error(`Failed to load Sentinel script: ${src}`));
      },
      { once: true },
    );
    document.head.appendChild(script);
  });

  pending.set(src, ready);
  return ready;
}

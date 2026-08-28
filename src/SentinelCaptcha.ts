import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue';
import { DEFAULT_BASE_URL, loadSentinelScript } from './loader';

/**
 * Shape of the `sentinel:solved` CustomEvent dispatched by the widget.
 */
interface SentinelSolvedDetail {
  token: string;
}

/**
 * `<SentinelCaptcha>` renders a Redeyed Sentinel CAPTCHA widget.
 *
 * Usage:
 *   <SentinelCaptcha :site-key="key" @verify="onVerify" @error="onError" />
 *
 * The widget runs entirely in the browser. When the human check passes it
 * dispatches a bubbling `sentinel:solved` DOM event whose `detail.token` is a
 * single-use verification token. Forward that token to YOUR server and verify
 * it with the Sentinel API (never expose your Secret Key to the client):
 *
 *   POST {baseUrl}/sentinel/siteverify
 *   Body:   { "secret": "<SECRET KEY>", "response": "<token>" }  (optional "remoteip")
 *   Success when `success === true` (response also carries `outcome`, `score`).
 *
 * Both keys come from the Redeyed Lab → Sentinel → Sites; the Secret Key is
 * shown once and stays server-side.
 */
export const SentinelCaptcha = defineComponent({
  name: 'SentinelCaptcha',
  props: {
    /** Public site key from https://redeyed.com/developers. Required. */
    siteKey: {
      type: String as PropType<string>,
      required: true,
    },
    /** Optional widget variant (maps to `data-widget`). */
    widget: {
      type: String as PropType<string>,
      default: undefined,
    },
    /** Optional theme, e.g. "light" | "dark" (maps to `data-theme`). */
    theme: {
      type: String as PropType<string>,
      default: undefined,
    },
    /** Optional colour scheme (maps to `data-scheme`). */
    scheme: {
      type: String as PropType<string>,
      default: undefined,
    },
    /** Optional widget width, e.g. "full" | "100%" | "340px" (maps to `data-width`). */
    width: {
      type: String as PropType<string>,
      default: undefined,
    },
    /**
     * Optional challenge difficulty: "easy" | "medium" | "hard" | "max" or 1-6
     * (maps to `data-difficulty`). Only raises difficulty above the adaptive
     * baseline — a risky visitor is always challenged hard regardless.
     */
    difficulty: {
      type: [String, Number] as PropType<string | number>,
      default: undefined,
    },
    /**
     * Optional number of verification steps, 1-7 (maps to `data-widget-steps`).
     * Paid plans only. A floor, like difficulty: it can raise the count above
     * the adaptive baseline, never lower it.
     */
    widgetSteps: {
      type: Number as PropType<number>,
      default: undefined,
    },
    /** Override the Sentinel host. Defaults to https://redeyed.com. */
    baseUrl: {
      type: String as PropType<string>,
      default: DEFAULT_BASE_URL,
    },
  },
  emits: {
    /** Fired with the verification token when the user solves the CAPTCHA. */
    verify: (token: string) => typeof token === 'string',
    /** Fired with an Error if the Sentinel script fails to load. */
    error: (err: Error) => err instanceof Error,
  },
  setup(props, { emit }) {
    // Template ref to the host <div> the widget mounts into.
    const root = ref<HTMLDivElement | null>(null);

    // Keep a handle to the listener so we can remove it on cleanup.
    const onSolved = (event: Event) => {
      const detail = (event as CustomEvent<SentinelSolvedDetail>).detail;
      const token = detail?.token;
      if (typeof token === 'string' && token.length > 0) {
        emit('verify', token);
      }
    };

    onMounted(() => {
      // Required prop guard: render nothing meaningful + warn.
      if (!props.siteKey) {
        // eslint-disable-next-line no-console
        console.warn(
          '[SentinelCaptcha] Missing required "site-key" prop. ' +
            'Get one at https://redeyed.com/developers',
        );
        return;
      }

      const el = root.value;
      if (!el) return;

      // The widget event bubbles, so listening on the host div is enough.
      el.addEventListener('sentinel:solved', onSolved);

      loadSentinelScript(props.baseUrl).catch((err: Error) => {
        emit('error', err);
      });
    });

    onBeforeUnmount(() => {
      root.value?.removeEventListener('sentinel:solved', onSolved);
    });

    // If the site key changes after mount, re-warn if it becomes empty.
    watch(
      () => props.siteKey,
      (key) => {
        if (!key) {
          // eslint-disable-next-line no-console
          console.warn('[SentinelCaptcha] "site-key" prop became empty.');
        }
      },
    );

    return () => {
      // Required prop missing: render nothing.
      if (!props.siteKey) {
        return null;
      }

      // Build only the data-* attributes that were provided.
      const attrs: Record<string, string> = {
        class: 'sentinel-captcha',
        'data-sitekey': props.siteKey,
      };
      if (props.widget) attrs['data-widget'] = props.widget;
      if (props.theme) attrs['data-theme'] = props.theme;
      if (props.scheme) attrs['data-scheme'] = props.scheme;
      if (props.width) attrs['data-width'] = props.width;
      if (props.difficulty != null && props.difficulty !== '') {
        attrs['data-difficulty'] = String(props.difficulty);
      }
      if (props.widgetSteps != null) {
        attrs['data-widget-steps'] = String(props.widgetSteps);
      }

      return h('div', { ref: root, ...attrs });
    };
  },
});

export default SentinelCaptcha;

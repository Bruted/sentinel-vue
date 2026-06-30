import type { App, Plugin } from 'vue';
import { SentinelCaptcha } from './SentinelCaptcha';

export { SentinelCaptcha };
export { DEFAULT_BASE_URL, loadSentinelScript, sentinelScriptUrl } from './loader';

/**
 * Vue plugin that registers `<SentinelCaptcha>` globally.
 *
 *   import { createApp } from 'vue';
 *   import RedeyedCaptcha from '@redeyed_/sentinel-vue';
 *   createApp(App).use(RedeyedCaptcha).mount('#app');
 *
 * You can also import the component directly:
 *   import { SentinelCaptcha } from '@redeyed_/sentinel-vue';
 */
export const RedeyedCaptcha: Plugin = {
  install(app: App) {
    app.component('SentinelCaptcha', SentinelCaptcha);
  },
};

export default RedeyedCaptcha;

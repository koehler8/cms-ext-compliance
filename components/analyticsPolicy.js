import { computed, inject, ref } from 'vue';
import { isCookieBannerEnabled } from '@koehler8/cms/utils/cookieConsent';

/**
 * What this site does with Google Analytics before a visitor chooses, read from
 * the same settings Vertex CMS acts on. `Privacy` and `Cookies` take their
 * wording from here, so neither can promise something the site does not do.
 *
 * - `usesAnalytics`: the site has a `googleId`. Without one, nothing loads.
 * - `showsBanner`: `VITE_SHOW_COOKIE_BANNER` is on, so visitors are asked.
 * - `startsOn`: analytics runs until the visitor declines. False when
 *   `analytics.consentMode` is "opt-in", where it waits until they accept.
 */
export function useAnalyticsPolicy() {
  const siteData = inject('siteData', ref({}));
  return {
    usesAnalytics: computed(() => Boolean(siteData.value?.site?.googleId)),
    showsBanner: isCookieBannerEnabled(),
    startsOn: computed(() => siteData.value?.site?.analytics?.consentMode !== 'opt-in'),
  };
}

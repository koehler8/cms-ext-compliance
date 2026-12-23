// The privacy and cookie policies must say what the site does with analytics.
// These run the real components against the real framework code, so a change on
// either side that makes the two disagree fails here.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, ref } from 'vue';
import {
  configureAnalyticsConsentMode,
  getConsentStatus,
  shouldEnableAnalytics,
} from '@koehler8/cms/utils/cookieConsent';
import Cookies from '../components/Cookies.vue';
import Privacy from '../components/Privacy.vue';

const ASKS_FIRST = /presented with a banner|only load these tracking scripts if you explicitly accept/;
const ON_BY_DEFAULT = /on by default/;
const OFF_BY_DEFAULT = /off by default|stays off unless/;
const NO_PROMPT = /without a consent prompt|do not show a consent prompt/;

let mounted;

/** Open a page of a site with these settings, as a visitor's browser would. */
async function open(component, { banner, mode, googleId = 'G-TEST123456', content = null }) {
  vi.stubEnv('VITE_SHOW_COOKIE_BANNER', banner);
  configureAnalyticsConsentMode(mode); // createCmsApp does this from the same setting
  const site = { title: 'Acme', url: 'https://acme.test', supportEmail: 'help@acme.test', googleId };
  if (mode) site.analytics = { consentMode: mode };
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(component, { content });
  app.provide('siteData', ref({ site }));
  app.mount(root);
  mounted.push(app);
  await nextTick();
  const text = () => root.textContent.replace(/\s+/g, ' ').trim();
  return {
    root,
    text,
    status: () => root.querySelector('.consent-status').textContent,
    press: async (label) => {
      const button = [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === label);
      button.click();
      await nextTick();
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  mounted = [];
});

afterEach(() => {
  mounted.forEach((app) => app.unmount());
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const SITES = [
  {
    name: 'banner off, analytics on until declined (the default)',
    settings: { banner: '', mode: undefined },
    startsOn: true,
    privacy: { says: [ON_BY_DEFAULT, NO_PROMPT, /turn analytics off, or back on, at any time/], never: [ASKS_FIRST, OFF_BY_DEFAULT, /banner/i] },
    cookies: { says: [ON_BY_DEFAULT, NO_PROMPT], never: [OFF_BY_DEFAULT, /notice/i] },
  },
  {
    name: 'banner off, analytics off until accepted',
    settings: { banner: '', mode: 'opt-in' },
    startsOn: false,
    privacy: { says: [OFF_BY_DEFAULT, NO_PROMPT, /only if you turn it on/], never: [ASKS_FIRST, ON_BY_DEFAULT, /banner/i] },
    cookies: { says: [OFF_BY_DEFAULT, /unless you turn it on here/], never: [ON_BY_DEFAULT, /notice/i] },
  },
  {
    name: 'banner on, analytics on until declined',
    settings: { banner: 'true', mode: 'opt-out' },
    startsOn: true,
    privacy: { says: [ON_BY_DEFAULT, /A banner lets you accept or decline/, /stays on unless you decline/], never: [ASKS_FIRST, OFF_BY_DEFAULT, NO_PROMPT] },
    cookies: { says: [ON_BY_DEFAULT, /notice on this site asks you once/, /notice will keep appearing/], never: [OFF_BY_DEFAULT, NO_PROMPT] },
  },
  {
    name: 'banner on, analytics off until accepted',
    settings: { banner: 'true', mode: 'opt-in' },
    startsOn: false,
    privacy: { says: [/presented with a banner/, /only load these tracking scripts if you explicitly accept/], never: [ON_BY_DEFAULT, NO_PROMPT] },
    cookies: { says: [OFF_BY_DEFAULT, /notice on this site asks you once/, /notice will keep appearing/], never: [ON_BY_DEFAULT, NO_PROMPT] },
  },
];

describe.each(SITES)('$name', ({ settings, startsOn, privacy, cookies }) => {
  it('Privacy says so and links to the off switch', async () => {
    const page = await open(Privacy, settings);
    privacy.says.forEach((words) => expect(page.text()).toMatch(words));
    privacy.never.forEach((words) => expect(page.text()).not.toMatch(words));
    expect(page.root.querySelectorAll('a[href="/cookies/"]')).toHaveLength(1);
  });

  it('Cookies says so, and its status matches what the framework does', async () => {
    const page = await open(Cookies, settings);
    cookies.says.forEach((words) => expect(page.text()).toMatch(words));
    cookies.never.forEach((words) => expect(page.text()).not.toMatch(words));
    expect(shouldEnableAnalytics()).toBe(startsOn);
    expect(page.status()).toBe(startsOn ? 'On (default)' : 'Off (default)');
  });

  it('the buttons turn analytics off and on, and the status follows', async () => {
    const page = await open(Cookies, settings);
    await page.press('Decline Analytics');
    expect(shouldEnableAnalytics()).toBe(false);
    expect(page.status()).toBe('Off');
    expect(page.text()).toMatch(/You declined analytics in this browser/);
    await page.press('Accept Analytics');
    expect(shouldEnableAnalytics()).toBe(true);
    expect(page.status()).toBe('On');
    expect(page.text()).toMatch(/You accepted analytics in this browser/);
  });
});

describe.each(['', 'true'])('a site without Google Analytics (banner "%s")', (banner) => {
  it('never says analytics is on, and still keeps a choice', async () => {
    const settings = { banner, mode: undefined, googleId: '' };
    const privacy = await open(Privacy, settings);
    const cookies = await open(Cookies, settings);
    for (const page of [privacy, cookies]) {
      expect(page.text()).toMatch(/does not load Google Analytics/);
      for (const words of [ASKS_FIRST, ON_BY_DEFAULT, OFF_BY_DEFAULT]) expect(page.text()).not.toMatch(words);
    }
    expect(cookies.status()).toBe('None yet');
    await cookies.press('Decline Analytics');
    expect(cookies.status()).toBe('Declined');
    expect(getConsentStatus()).toBe('declined');
  });
});

it('treats an unknown setting the way the framework does: on until declined', async () => {
  const page = await open(Cookies, { banner: '', mode: 'typo' });
  expect(shouldEnableAnalytics()).toBe(true);
  expect(page.status()).toBe('On (default)');
});

it('leaves the text a site wrote itself alone', async () => {
  const content = { lastUpdated: 'May 2026', intro: 'Our own policy.' };
  const page = await open(Privacy, { banner: '', mode: undefined, content });
  expect(page.text()).toBe('Acme - Privacy PolicyLast revised: May 2026Our own policy.');
});

it('reads as whole sentences', async () => {
  const page = await open(Cookies, { banner: '', mode: undefined });
  expect(page.text()).toContain(
    'We use Google Analytics, which sets cookies, to see how our website is used. It is on by default, without a consent prompt. ' +
      'You can turn it off here at any time. Your choice applies to this browser. Analytics: On (default)',
  );
});

// Each legal page is a page of its own: one <h1>, and no level skipped below it.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, ref } from 'vue';
import CookieConsent from '../components/CookieConsent.vue';
import Cookies from '../components/Cookies.vue';
import Privacy from '../components/Privacy.vue';
import Terms from '../components/Terms.vue';

const PAGES = [['Terms', Terms], ['Privacy', Privacy], ['Cookies', Cookies]];
const mounted = [];

async function open(component, content = null) {
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(component, component === CookieConsent ? {} : { content });
  app.provide('siteData', ref({ site: { title: 'Acme', url: 'https://acme.test', googleId: 'G-TEST123456' } }));
  app.mount(root);
  mounted.push(app);
  await nextTick();
  return root;
}

const levels = (root) => [...root.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => Number(h.tagName[1]));

function expectSoundOutline(found) {
  expect(found[0]).toBe(1);
  expect(found.filter((level) => level === 1)).toHaveLength(1);
  found.slice(1).forEach((level, index) => expect(level - found[index]).toBeLessThanOrEqual(1));
}

afterEach(() => {
  mounted.splice(0).forEach((app) => app.unmount());
  document.body.replaceChildren();
  localStorage.clear();
  vi.unstubAllEnvs();
});

describe.each(PAGES)('%s', (name, component) => {
  it('titles the page with its only h1, and sections with h2', async () => {
    const root = await open(component);
    expect(root.querySelector('h1').className).toBe('legal-card__title');
    expectSoundOutline(levels(root));
    expect(levels(root)).toContain(2);
  });

  it('leaves room for headings in the HTML a site writes', async () => {
    const root = await open(component, {
      body: '<h2>Ours</h2><p>One.</p><h3>Detail</h3>',
      sections: [{ title: 'Refunds', body: '<h3>When</h3><p>Two.</p>' }, { title: 'Contact', html: '<h3>Post</h3>' }],
    });
    expect(levels(root)).toEqual([1, ...(name === 'Cookies' ? [2] : []), 2, 3, 2, 3, 2, 3]);
  });

  // jsdom applies no scoped styles, so the size that keeps an h2 looking as it
  // did as an h3 is checked in the source.
  it('keeps section titles at the size they had, with no style left on h3', () => {
    const source = readFileSync(`components/${name}.vue`, 'utf8');
    expect(source).toMatch(/\.legal-content \.legal-section > h2 \{\s*font-size: 1\.17em;/);
    expect(source).not.toMatch(/\bh3\b[^>\n]*\{/);
  });
});

it.each(PAGES)('the cookie banner after %s starts a part of its own', async (name, component) => {
  vi.stubEnv('VITE_SHOW_COOKIE_BANNER', 'true');
  await open(component);
  const banner = await open(CookieConsent);
  expect(levels(banner)).toEqual([2]);
  expectSoundOutline(levels(document.body));
});

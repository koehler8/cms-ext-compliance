// The default Terms and Privacy are shown on live sites that have not written
// their own, so they may only say what is true of any plain content website.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, ref } from 'vue';
import Privacy from '../components/Privacy.vue';
import Terms from '../components/Terms.vue';

const NEVER = /wallet|token|crypto|blockchain|\bNFT|staking|private key|digital asset|ethereum|\bKYC\b|arbitrat|class action|cayman|GDPR|telegram|D2SG|Disruptive/i;
const mounted = [];

async function open(component, { site = {}, legal = null, page = null, content = null } = {}) {
  vi.stubEnv('VITE_SHOW_COOKIE_BANNER', '');
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(component, { content });
  app.provide('siteData', ref({
    site: { title: 'Acme — the best widgets anywhere', url: 'https://www.acme.test/', supportEmail: 'help@acme.test', ...site },
    shared: { content: legal ? { legal } : {} },
  }));
  app.provide('pageContent', ref(page ? { legal: page } : {}));
  app.mount(root);
  mounted.push(app);
  await nextTick();
  return { root, text: root.textContent.replace(/\s+/g, ' ').trim(), titles: [...root.querySelectorAll('h3')].map((h) => h.textContent) };
}

afterEach(() => {
  mounted.splice(0).forEach((app) => app.unmount());
  document.body.replaceChildren();
  vi.unstubAllEnvs();
});

describe.each([['Terms', Terms], ['Privacy', Privacy]])('default %s', (name, component) => {
  it.each(['', 'G-TEST123456'])('claims nothing a plain website does not do (googleId "%s")', async (googleId) => {
    const { text } = await open(component, { site: { googleId } });
    expect(text).not.toMatch(NEVER);
    expect(text).not.toMatch(/undefined|null|\{\{|\[object/);
  });

  it('names no operator and no law unless the site gives them', async () => {
    const { text } = await open(component);
    expect(text).toContain('acme.test (the “website”)');
    expect(text).toContain('mean the operator of the website');
    expect(text).not.toMatch(/operated by|governed by the laws|courts located/);
  });

  it('names the operator the site gives, page before shared', async () => {
    expect((await open(component, { legal: { operator: 'Acme LLC' } })).text).toContain('The website is operated by Acme LLC.');
    expect((await open(component, { legal: { operator: 'Acme LLC' }, page: { operator: 'Page Co' } })).text).toContain('The website is operated by Page Co.');
  });

  it('heads the page with the company name rather than a tagline', async () => {
    expect((await open(component, { legal: { company: 'Acme' } })).text).toMatch(name === 'Terms' ? /^Acme - Terms of Service/ : /^Acme - Privacy Policy/);
  });

  it('numbers its sections, with the ones a site adds among them', async () => {
    const plain = await open(component);
    const more = await open(component, { content: { additions: [{ id: 'kiosks', title: 'Our kiosks', paragraphs: ['About kiosks.'] }] } });
    expect(more.titles).toHaveLength(plain.titles.length + 1);
    more.titles.forEach((title, index) => expect(title.startsWith(`${index + 1}. `)).toBe(true));
    expect(more.root.querySelector('#kiosks').textContent).toContain('About kiosks.');
  });

  it('gives way to the text a site wrote', async () => {
    const { text } = await open(component, { content: { title: 'Ours', intro: 'Our own.', additions: [{ title: 'Extra' }] } });
    expect(text).toMatch(/Our own\.$/);
  });

  it('reads properly with no email or address', async () => {
    const { text } = await open(component, { site: { supportEmail: '', url: '' } });
    expect(text).toContain('Use the contact details on the website.');
    expect(text).not.toMatch(/email {2}|email \.|@/);
  });
});

it('names the law, and the courts only with it', async () => {
  const law = { governingLaw: 'the State of California' };
  const both = (await open(Terms, { legal: { ...law, courts: 'Orange County, California' } })).text;
  expect(both).toContain('governed by the laws of the State of California, without');
  expect(both).toContain('courts located in Orange County, California, and you');
  expect((await open(Terms, { legal: law })).text).not.toContain('courts located');
  expect((await open(Terms, { legal: { courts: 'Orange County, California' } })).text).not.toContain('Orange County');
});

it('puts nothing a site supplies into the page as HTML', async () => {
  const { root } = await open(Privacy, { legal: { operator: '<img src=x>' } });
  expect(root.querySelector('img')).toBeNull();
});

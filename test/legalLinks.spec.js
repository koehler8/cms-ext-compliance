// The links in the legal bar must open the page the visitor expects, in the
// language they are reading, at the address the site is served at.
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, ref } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import Legal from '../components/Legal.vue';

const mounted = [];
const page = { template: '<div />' };

// The same shape of routes as the framework: a language other than the site's
// main one is a `locale` param, the main one has no prefix.
async function open(path, site = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/:locale(de|fil)/:pathMatch(.*)*', component: page },
      { path: '/:pathMatch(.*)*', component: page },
    ],
  });
  await router.push(path);
  const siteData = ref({ site: { title: 'Acme', ...site } });
  const root = document.body.appendChild(document.createElement('div'));
  const app = createApp(Legal);
  app.use(router);
  app.provide('siteData', siteData);
  app.provide('pageContent', ref({}));
  app.mount(root);
  mounted.push(app);
  const links = () => [...root.querySelectorAll('a')];
  return { router, siteData, links, hrefs: () => links().map((a) => a.getAttribute('href')) };
}

afterEach(() => {
  mounted.splice(0).forEach((app) => app.unmount());
  document.body.replaceChildren();
});

describe('Legal links', () => {
  it.each([
    ['/', false, ['/terms', '/privacy', '/cookies']],
    ['/about', false, ['/terms', '/privacy', '/cookies']],
    ['/', true, ['/terms/', '/privacy/', '/cookies/']],
    ['/de', false, ['/de/terms', '/de/privacy', '/de/cookies']],
    ['/de/', true, ['/de/terms/', '/de/privacy/', '/de/cookies/']],
    ['/fil/about/', true, ['/fil/terms/', '/fil/privacy/', '/fil/cookies/']],
  ])('on %s with trailingSlash %s', async (path, trailingSlash, expected) => {
    expect((await open(path, { trailingSlash })).hrefs()).toEqual(expected);
  });

  it('adds the slash only when the setting is exactly true', async () => {
    expect((await open('/', { trailingSlash: 'false' })).hrefs()).toEqual(['/terms', '/privacy', '/cookies']);
  });

  it('follows the visitor to another language, and the settings when they arrive', async () => {
    const { router, siteData, hrefs } = await open('/');
    await router.push('/de/about');
    siteData.value = { site: { title: 'Acme', trailingSlash: true } };
    await nextTick();
    expect(hrefs()).toEqual(['/de/terms/', '/de/privacy/', '/de/cookies/']);
  });

  it('does not tell search engines to ignore the site\u2019s own pages', async () => {
    (await open('/')).links().forEach((a) => expect(a.hasAttribute('rel')).toBe(false));
  });
});

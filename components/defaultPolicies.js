import { computed, inject, ref } from 'vue';

/**
 * The Terms and Privacy text a site shows until it writes its own. It has to be
 * true of a plain content website: no accounts, no sales, nothing about who runs
 * the site that the site has not said itself.
 *
 * A site fills in what only it can know under `content.legal` (page first, then
 * shared, like `Legal`):
 * - `operator`: who runs the site. Without it the text says "the operator of the
 *   website" and names nobody.
 * - `governingLaw`, e.g. "the State of California". Without it no law is named.
 * - `courts`, e.g. "Orange County, California". Used only with `governingLaw`.
 *
 * `content.terms.additions` and `content.privacy.additions` add sections to this
 * text, in the same shape as `sections`, which replaces it.
 */
const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

export function useSiteDetails() {
  const siteData = inject('siteData', ref({}));
  const pageContent = inject('pageContent', ref({}));
  return computed(() => {
    const site = siteData.value?.site ?? {};
    const legal = pageContent.value?.legal ?? siteData.value?.shared?.content?.legal ?? {};
    const name = trimmed(legal.company) || trimmed(site.title);
    const address = trimmed(site.url).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '');
    return {
      name,
      website: address || name || 'this address',
      operator: trimmed(legal.operator),
      governingLaw: trimmed(legal.governingLaw),
      courts: trimmed(legal.courts),
      email: trimmed(site.supportEmail),
    };
  });
}

const operatedBy = ({ operator }) => (operator ? ` The website is operated by ${operator}.` : '');
const contact = ({ email }) => (email ? `email ${email}` : 'use the contact details on the website');
const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const numbered = (sections) =>
  sections.map((section, index) => ({ ...section, title: `${index + 1}. ${section.title}` }));
const added = (additions) => (Array.isArray(additions) ? additions.filter((section) => section?.title) : []);

export function defaultTerms(site, additions) {
  return {
    intro:
      `These Terms of Service (the “Terms”) apply to the website at ${site.website} (the “website”).${operatedBy(site)} ` +
      'In these Terms, “we,” “us” and “our” mean the operator of the website. They replace all earlier versions. ' +
      'By using the website you agree to these Terms. If you don’t agree, please don’t use it.',
    sections: numbered([
      {
        title: 'What these Terms cover',
        paragraphs: [
          'These Terms cover this website. If we offer a product or service that has its own terms, those terms apply when you use it.',
        ],
      },
      {
        title: 'Using the website',
        paragraphs: ['You may read, link to and share the website. When you use it, you agree not to:'],
        list: [
          'break the law or infringe anyone else’s rights;',
          'attack, overload, probe or interfere with the website; or',
          'copy substantial parts of it, or present them as your own, without our permission.',
        ],
      },
      {
        title: 'Our content',
        paragraphs: [
          'The text, images, design, names and logos on the website belong to us or to others who let us use them. These Terms don’t give you ownership of any of it.',
        ],
      },
      {
        title: 'What you send us',
        paragraphs: [
          'If you email us or fill in a form, send only what you have the right to share, and please don’t include anything confidential. We may use ideas and suggestions you send us without owing you anything. Our Privacy Policy explains how we handle personal information.',
        ],
      },
      {
        title: 'Information on the website',
        paragraphs: [
          'The website is for general information and entertainment. It may contain mistakes or be out of date, and plans it describes may change. Nothing on it is legal, financial, medical or other professional advice.',
        ],
      },
      {
        title: 'Other websites',
        paragraphs: [
          'The website may link to websites and services we don’t control. Their own terms and privacy policies apply when you use them.',
        ],
      },
      ...added(additions),
      {
        title: 'Disclaimers',
        paragraphs: [
          'The website is provided “as is” and “as available.” To the extent the law allows, we disclaim all implied warranties, including merchantability, fitness for a particular purpose and non-infringement, and we don’t promise that the website will be uninterrupted, secure or error-free.',
          'Some places don’t allow these disclaimers, so some of them may not apply to you.',
        ],
      },
      {
        title: 'Limitation of liability',
        paragraphs: [
          'To the extent the law allows, we are not liable for indirect, incidental, special, consequential or punitive damages, or for lost profits or lost data. Our total liability for any claim relating to the website is limited to US$100.',
          'Nothing in these Terms limits any liability that the law does not allow us to limit.',
        ],
      },
      {
        title: site.governingLaw ? 'Governing law and disputes' : 'Disputes',
        paragraphs: [
          `If you have a problem, please ${contact(site)} first. Most issues can be resolved quickly that way.`,
          site.governingLaw &&
            `These Terms are governed by the laws of ${site.governingLaw}, without regard to its conflict-of-law rules.` +
              (site.courts
                ? ` Any dispute we can’t resolve informally will be decided by the state or federal courts located in ${site.courts}, and you and we agree to their jurisdiction. Either of us may instead bring a claim in small-claims court if it qualifies.`
                : ''),
          'You keep any protections that the law where you live gives you and that can’t be waived by agreement.',
        ],
      },
      {
        title: 'Changes to these Terms',
        paragraphs: [
          'We may update these Terms from time to time. We will post the new version on this page with a new date. If you keep using the website after a change, you accept the updated Terms.',
        ],
      },
      {
        title: 'Contact us',
        paragraphs: [`Questions about these Terms? ${capitalized(contact(site))}.`],
      },
    ]),
  };
}

// `body` is HTML, so nothing a site supplies goes into it.
function analyticsBody({ usesAnalytics, showsBanner, startsOn }) {
  if (!usesAnalytics) return '<p>This website does not load Google Analytics.</p>';
  const settings = '<a href="/cookies/">Cookie Policy page</a>';
  const where = `You can turn analytics off, or back on, at any time on our ${settings}. Your choice applies to the browser you make it in.`;
  const purpose = 'We use Google Analytics, which sets cookies, to see how our website is used';
  if (showsBanner && !startsOn) {
    return (
      '<p>When you first visit our website, you will be presented with a banner that lets you accept or decline Google Analytics, ' +
      'which sets cookies and shows us how our website is used. We will only load these tracking scripts if you explicitly accept. ' +
      `You can change your choice at any time on our ${settings}. It applies to the browser you make it in.</p>`
    );
  }
  if (showsBanner) {
    return `<p>${purpose}. It is on by default from your first visit. A banner lets you accept or decline it, and it stays on unless you decline. ${where}</p>`;
  }
  if (startsOn) {
    return `<p>${purpose}. It is on by default from your first visit, without a consent prompt. ${where}</p>`;
  }
  return (
    `<p>${purpose}, but only if you turn it on. It is off by default, and we do not show a consent prompt. ` +
    `You can turn analytics on, or back off, at any time on our ${settings}. Your choice applies to the browser you make it in.</p>`
  );
}

export function defaultPrivacy(site, analytics, additions) {
  return {
    intro:
      `This Privacy Policy explains what information we collect when you visit ${site.website} (the “website”), how we use it and the choices you have.${operatedBy(site)} ` +
      'In this policy, “we,” “us” and “our” mean the operator of the website.',
    sections: numbered([
      {
        title: 'What we collect',
        list: [
          'What you send us. If you email us or fill in a form on the website, we receive what you choose to send, such as your name, email address and message.',
          'Technical information. The company that hosts the website automatically receives basic details of each request, such as your IP address, your browser type and the time.',
          analytics.usesAnalytics &&
            'Usage information. When Google Analytics is on, it tells us things like which pages are viewed, visitors’ approximate location and type of device, and which website they came from.',
        ],
      },
      {
        title: 'What we don’t ask for',
        paragraphs: [
          'We don’t ask for payment card numbers, government ID numbers, health information or passwords on this website. Please don’t send them to us.',
        ],
      },
      {
        title: 'Cookies and analytics',
        body: analyticsBody(analytics),
        paragraphs: [
          'The website may also keep a few small items in your browser, such as your language and your analytics choice.',
          'Some browsers can send a “Do Not Track” signal. The website does not respond to it.',
        ],
      },
      {
        title: 'How we use information',
        list: [
          'to answer you and send you what you asked for;',
          'to understand how the website is used and improve it;',
          'to keep the website secure and prevent abuse; and',
          'to meet our legal obligations.',
        ],
      },
      {
        title: 'Who we share it with',
        paragraphs: ['We don’t sell your personal information. We share it only:'],
        list: [
          `with companies that help us run the website, such as our hosting, email${analytics.usesAnalytics ? ', form and analytics' : ' and form'} providers;`,
          'when the law requires it, or to protect someone’s rights or safety; and',
          'with a new owner, if the website changes hands. They would have to honor this policy for information we already hold.',
        ],
      },
      {
        title: 'Content from other companies',
        paragraphs: [
          'Some pages may load fonts, images or videos from other companies, or link to their websites. Those companies receive your IP address when your browser contacts them, and their own privacy policies apply.',
        ],
      },
      ...added(additions),
      {
        title: 'How long we keep it',
        paragraphs: [
          'We keep messages for as long as we need them to answer you and follow up. Technical and usage information is kept for a limited time.',
        ],
      },
      {
        title: 'Your choices and rights',
        paragraphs: [
          `You can ask us what personal information we hold about you, and ask us to correct it or delete it. To do that, ${contact(site)}. We may need to confirm that the request is yours. The law where you live may give you other rights, and we will respond within the time it requires.`,
        ],
      },
      {
        title: 'Children',
        paragraphs: [
          `We don’t knowingly collect personal information from children under 13. If you believe a child has sent us personal information, ${contact(site)} and we will delete it.`,
        ],
      },
      {
        title: 'Security and location',
        paragraphs: [
          'We take reasonable steps to protect the information we hold, but no website or system is perfectly secure. Information may be stored and processed in the United States and in other countries where the companies that help us operate.',
        ],
      },
      {
        title: 'Changes to this policy',
        paragraphs: ['We may update this policy from time to time. We will post the new version on this page with a new date.'],
      },
      {
        title: 'Contact us',
        paragraphs: [`Questions or requests about privacy? ${capitalized(contact(site))}.`],
      },
    ]),
  };
}

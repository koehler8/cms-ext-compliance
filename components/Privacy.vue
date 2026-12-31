<template>
  <section class="legal-page section-shell" data-analytics-section="privacy">
    <div class="container legal-page__container">
      <article class="legal-card" :class="{ 'legal-card--default': !hasCustomContent }">
        <header class="legal-card__header">
          <h1 class="legal-card__title">{{ headerTitle }}</h1>
          <span class="legal-divider" aria-hidden="true"></span>
          <p class="legal-card__meta">Last revised: {{ lastUpdated }}</p>
        </header>
        <div class="legal-content">
          <p v-if="intro">{{ intro }}</p>
          <div
            v-if="customBody"
            class="legal-rich-text"
            v-html="customBody"
          />
          <section
            v-for="(section, index) in sections"
            :key="section.id || index"
            :id="section.anchor || undefined"
            class="legal-section"
          >
            <h2 v-if="section.title">{{ section.title }}</h2>
            <p v-if="section.summary">{{ section.summary }}</p>
            <div
              v-if="section.body"
              class="legal-rich-text"
              v-html="section.body"
            />
            <p
              v-for="(paragraph, paragraphIndex) in section.paragraphs"
              :key="`paragraph-${paragraphIndex}`"
            >
              {{ paragraph }}
            </p>
            <ul v-if="section.list.length">
              <li
                v-for="(item, itemIndex) in section.list"
                :key="`item-${itemIndex}`"
              >
                {{ item }}
              </li>
            </ul>
          </section>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  import { computed, onMounted } from 'vue';
  import { useAnalyticsPolicy } from './analyticsPolicy.js';
  import { defaultPrivacy, useSiteDetails } from './defaultPolicies.js';

  const props = defineProps({
    content: {
      type: Object,
      default: null,
    },
    configKey: {
      type: String,
      default: null,
    },
  });

  const site = useSiteDetails();
  const { usesAnalytics, showsBanner, startsOn } = useAnalyticsPolicy();

  const customContent = computed(() =>
    props.content && typeof props.content === 'object' ? props.content : null,
  );

  const headerTitle = computed(() => {
    if (customContent.value?.title) {
      return customContent.value.title;
    }
    if (site.value.name) {
      return `${site.value.name} - Privacy Policy`;
    }
    return 'Privacy Policy';
  });

  const lastUpdated = computed(() => customContent.value?.lastUpdated || 'December 2026');
  const customIntro = computed(() =>
    typeof customContent.value?.intro === 'string' ? customContent.value.intro : '',
  );
  const customBody = computed(() =>
    typeof customContent.value?.body === 'string' ? customContent.value.body : '',
  );

  // A section is addressable (`/terms#refunds`) only when the content gave it an
  // `id`. The title is never used: an address derived from a heading would
  // change whenever the heading was reworded, and break every link to it.
  function explicitSectionId(value) {
    if (typeof value !== 'string') return null;
    const id = value.trim();
    return id && !/\s/.test(id) ? id : null;
  }

  function normalizeSectionItems(sections) {
    if (!Array.isArray(sections)) return [];
    return sections
      .map((section, index) => {
        if (!section || typeof section !== 'object') return null;
        const paragraphs = Array.isArray(section.paragraphs)
          ? section.paragraphs.filter((text) => typeof text === 'string' && text.trim().length)
          : [];
        const list = Array.isArray(section.list)
          ? section.list.filter((text) => typeof text === 'string' && text.trim().length)
          : [];
        const summary = typeof section.summary === 'string' ? section.summary : null;
        const body = typeof section.body === 'string' ? section.body : null;
        const html = typeof section.html === 'string' ? section.html : null;
        const title = typeof section.title === 'string' ? section.title : '';
        if (!title && !summary && !body && !html && !paragraphs.length && !list.length) {
          return null;
        }
        return {
          id: section.id || title || `section-${index}`,
          anchor: explicitSectionId(section.id),
          title,
          summary,
          body: body || html,
          paragraphs,
          list,
        };
      })
      .filter(Boolean);
  }

  const customSections = computed(() => normalizeSectionItems(customContent.value?.sections));
  const hasCustomContent = computed(
    () => Boolean(customIntro.value || customBody.value || customSections.value.length),
  );

  // Text the site wrote replaces the default whole; the two are never mixed.
  const shown = computed(() =>
    hasCustomContent.value
      ? { intro: customIntro.value, sections: customContent.value?.sections }
      : defaultPrivacy(
          site.value,
          { usesAnalytics: usesAnalytics.value, showsBanner, startsOn: startsOn.value },
          customContent.value?.additions,
        ),
  );
  const intro = computed(() => shown.value.intro);
  const sections = computed(() => normalizeSectionItems(shown.value.sections));

  // Vertex CMS rebuilds a page's components in the browser as it loads, which
  // loses the place the browser took from the address's `#id`: a link to a
  // section would open at the top of the page. When the address names one of
  // this document's own sections, go there once the section is in place.
  onMounted(() => {
    let target = '';
    try {
      target = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    if (!target || !sections.value.some((section) => section.anchor === target)) return;
    document.getElementById(target)?.scrollIntoView();
  });
</script>



<style scoped>
.legal-page {
  background: var(
    --legal-page-bg,
    color-mix(in srgb, var(--brand-bg-900, #04050a) 90%, #020207 10%)
  );
}

.legal-page__container {
  max-width: 920px;
  margin: 0 auto;
}

.legal-card {
  --legal-card-color: var(
    --legal-card-text,
    var(--brand-card-text, var(--ui-text-primary, #1f2a44))
  );
  --legal-card-color-muted: color-mix(in srgb, var(--legal-card-color) 70%, transparent);
  --legal-card-color-subtle: color-mix(in srgb, var(--legal-card-color) 55%, transparent);
  background: var(--legal-card-bg, var(--brand-surface-card-bg, #ffffff));
  color: var(--legal-card-color);
  border-radius: var(--brand-card-radius, 28px);
  border: 1px solid
    color-mix(in srgb, var(--brand-surface-card-border, rgba(78, 105, 155, 0.35)) 80%, transparent);
  box-shadow: var(--legal-card-shadow, 0 35px 70px rgba(4, 6, 15, 0.35));
  padding: clamp(28px, 6vw, 56px);
}

.legal-card__header {
  text-align: center;
  margin-bottom: clamp(20px, 4vw, 36px);
}

.legal-card__title {
  margin: 0;
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--legal-card-color, currentColor);
}

.legal-card__meta {
  margin: 14px 0 0;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(
    --legal-card-meta-color,
    var(--legal-card-color-subtle, color-mix(in srgb, var(--ui-text-muted, rgba(31, 42, 68, 0.7)) 90%, transparent))
  );
}

.legal-divider {
  display: block;
  width: 72px;
  height: 2px;
  margin: 18px auto 0;
  background: var(
    --legal-divider-color,
    color-mix(in srgb, var(--brand-border-highlight, rgba(79, 108, 240, 0.6)) 90%, transparent)
  );
  border-radius: 999px;
}

.legal-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  line-height: 1.7;
  color: inherit;
}

/* A section opened by its address (`#id`) lands clear of a sticky site header.
   Vertex CMS already offsets the page (`html { scroll-padding-top }`); this
   adds breathing room, and a site with a taller header sets the variable. */
.legal-section {
  scroll-margin-top: var(--legal-section-scroll-margin, 1.5rem);
}

/* Section titles are h2 for the document outline, at the size of an h3. */
.legal-content .legal-section > h2 {
  font-size: 1.17em;
}

.legal-content p {
  margin: 0;
}

.legal-content strong {
  color: var(--legal-strong-color, var(--legal-card-color));
}

/* Themes colour headings and links for the page, and on some that colour
   disappears against the card. The default text keeps to the card's own colour;
   text a site wrote keeps whatever its theme gives it. */
.legal-card--default h2 {
  color: var(--legal-card-color);
}

.legal-card--default .legal-content :deep(a) {
  color: inherit;
  text-decoration: underline;
}

.legal-content ul {
  margin: 0;
  padding-left: 1.2rem;
  line-height: 1.6;
}

.legal-content li + li {
  margin-top: 0.35rem;
}
</style>

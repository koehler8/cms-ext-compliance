// The date line is small text, so it needs 4.5:1 like the text below it. Mixing
// the card's text colour with anything loses contrast, and by how much depends
// on the theme; the colour in full is right on every theme whose text is.
// jsdom applies no scoped styles, so this reads the source.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it.each(['Terms', 'Privacy', 'Cookies'])('%s shows its date in the full text colour of the card', (name) => {
  const source = readFileSync(`components/${name}.vue`, 'utf8');
  const [, rule] = source.match(/\.legal-card__meta \{([^}]*)\}/);
  expect(rule).toMatch(/^\s*color: var\(--legal-card-meta-color, var\(--legal-card-color\)\);$/m);
  expect(rule).not.toMatch(/opacity|color-mix/);
});

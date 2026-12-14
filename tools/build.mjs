// Generates every .html page of the site from tools/content.json.
//
//   node tools/build.mjs
//
// Plain Node.js (version 18 or newer), no packages to install. Run it from
// anywhere; it always writes into this folder's parent (the site root).
//
// Every link, stylesheet, font and image inside the site uses a relative path,
// so the folder works wherever you put it.
//
// Note: this rewrites the generated pages. If you prefer to hand-edit the HTML
// files instead, that's fine too; just don't run this script afterwards.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/content.json'), 'utf8'));
const { site } = content;

// ---------- helpers ----------

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isExternal = (url) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

// Page file for a site path: "/" -> "index.html", "/about" -> "about.html".
const pageFile = (slug) => (slug === '' || slug === '/' ? 'index.html' : `${slug.replace(/^\//, '')}.html`);

// Link target: other websites unchanged, site pages become "page.html".
const href = (url) => (isExternal(url) || url.startsWith('#') ? url : pageFile(url));

// Image paths: other websites unchanged, site files relative ("images/x.jpg").
const src = (s) => (isExternal(s) ? s : s.replace(/^\/+/, ''));

// Text may contain simple inline HTML (links, line breaks). Site links in it are
// made relative, and links to other websites open in a new tab.
const inline = (html) =>
  String(html).replace(/<a href="([^"]*)"/g, (_, url) =>
    isExternal(url) ? `<a href="${url}" target="_blank" rel="noreferrer"` : `<a href="${href(url)}"`,
  );

// Optional fine-tuning on any block, in pixels: "spaceBefore" / "spaceAfter",
// plus "spaceBeforeMobile" / "spaceAfterMobile" for 750px and narrower.
// Returns the attributes to add to the block's element.
const space = (b, extra = [], cls = []) => {
  const st = [...extra];
  const c = [...cls];
  if (b.spaceBefore != null) { st.push(`--mt: ${b.spaceBefore}px`); c.push('sb'); }
  if (b.spaceBeforeMobile != null) { st.push(`--mt-m: ${b.spaceBeforeMobile}px`); if (b.spaceBefore == null) c.push('sbm'); }
  if (b.spaceAfter != null) { st.push(`--mb: ${b.spaceAfter}px`); c.push('sa'); }
  if (b.spaceAfterMobile != null) { st.push(`--mb-m: ${b.spaceAfterMobile}px`); if (b.spaceAfter == null) c.push('sam'); }
  return (c.length ? ` data-space="${c.join(' ')}"` : '') + (st.length ? ` style="${st.join('; ')}"` : '');
};

const pct = (n) => `${+(n * 100).toFixed(4)}%`;

// ---------- blocks ----------

function img(im, extra = '') {
  const size = im.width && im.height ? ` width="${im.width}" height="${im.height}"` : '';
  return `<img src="${esc(src(im.src))}" alt="${esc(im.alt ?? '')}"${size} loading="lazy"${extra}>`;
}

function imageBlock(b) {
  const classes = ['block', 'image'];
  const style = [];
  if (b.captionSpace === false) classes.push('no-caption-space');
  if (b.float === 'left') {
    classes.push('float-left');
    // Width in grid columns, like a column: (100% + gutter) * span/12 - gutter.
    style.push(`width: calc((100% + var(--gutter)) * ${b.floatSpan ?? 6} / 12 - var(--gutter))`);
  }
  const figStyle = b.maxWidth ? ` style="max-width: ${b.maxWidth}px"` : '';
  const picture = b.crop
    ? `<div class="crop" style="aspect-ratio: ${b.crop}">${img(b)}</div>`
    : img(b);
  return `<div class="${classes.join(' ')}"${space(b, style)}>
  <figure${figStyle}>
    ${picture}
    <figcaption>${b.caption ? esc(b.caption) : ''}</figcaption>
  </figure>
</div>`;
}

function galleryBlock(b) {
  const cols = b.columns ?? 3;
  const vars = [
    `--cols: ${cols}`,
    `--cols-small: ${b.columnsSmall ?? Math.min(cols, 2)}`,
    b.gap != null && `--gap: ${b.gap}px`,
    b.rowGap != null && `--row-gap: ${b.rowGap}px`,
    b.inset != null && `--inset: ${pct(b.inset)}`,
  ].filter(Boolean);
  const cells = b.images
    .map((im) =>
      b.crop
        ? `  <div class="cell"><div class="crop" style="aspect-ratio: ${b.crop}">${img(im)}</div></div>`
        : `  <div class="cell">${img(im)}</div>`,
    )
    .join('\n');
  return `<div class="block gallery"${space(b, vars)}>\n${cells}\n</div>`;
}

// Text and list blocks that follow each other share one text area, so the
// spacing between them matches the original (24px, not a full block gap).
function textArea(group) {
  const first = group[0];
  const classes = ['block', 'text'];
  if (first.align) classes.push(first.align);
  if (first.size === 'small') classes.push('small');
  const inner = group
    .map((b) =>
      b.type === 'list'
        ? `<${b.ordered ? 'ol' : 'ul'}>\n${b.items.map((i) => `    <li><p>${inline(i)}</p></li>`).join('\n')}\n  </${b.ordered ? 'ol' : 'ul'}>`
        : b.paragraphs.map((p) => `<p>${inline(p)}</p>`).join('\n  '),
    )
    .join('\n  ');
  const last = group.at(-1);
  const sp = { spaceBefore: first.spaceBefore, spaceBeforeMobile: first.spaceBeforeMobile,
               spaceAfter: last.spaceAfter, spaceAfterMobile: last.spaceAfterMobile };
  return `<div class="${classes.join(' ')}"${space(sp)}>\n  ${inner}\n</div>`;
}

function block(b, parentSpan) {
  switch (b.type) {
    case 'heading': {
      const cls = ['block', 'heading', b.align === 'left' && 'left', b.section && 'section'].filter(Boolean).join(' ');
      const tag = b.level === 1 ? 'h1' : 'h2';
      return `<${tag} class="${cls}"${space(b)}>${esc(b.text).replace(/\n/g, '<br>')}</${tag}>`;
    }
    case 'image':
      return imageBlock(b);
    case 'gallery':
      return galleryBlock(b);
    case 'video':
      return `<div class="block video"${space(b)}>
  <iframe src="https://www.youtube-nocookie.com/embed/${esc(b.youtubeId)}" title="YouTube video" loading="lazy"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
</div>`;
    case 'button':
      return `<p class="block button-wrap"${space(b)}><a class="button" href="${esc(href(b.url))}">${esc(b.label)}</a></p>`;
    case 'row':
      return `<div class="block row"${space(b)}>\n${b.cols
        .map((c) => {
          const style = [`width: ${pct(c.span / parentSpan)}`];
          if (c.offset) style.push(`margin-left: ${pct(c.offset / parentSpan)}`);
          return `<div class="col" style="${style.join('; ')}">\n${blocks(c.blocks, c.span)}\n</div>`;
        })
        .join('\n')}\n</div>`;
    default:
      console.warn(`Unknown block type "${b.type}" was skipped.`);
      return '';
  }
}

// Renders a list of blocks. parentSpan is the width of the area in grid columns (12 = full width).
function blocks(list, parentSpan = 12) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b.type === 'text' || b.type === 'list') {
      const group = [b];
      while (
        i + 1 < list.length &&
        ['text', 'list'].includes(list[i + 1].type) &&
        (list[i + 1].align ?? null) === (b.align ?? null) &&
        (list[i + 1].size ?? null) === (b.size ?? null)
      ) group.push(list[++i]);
      out.push(textArea(group));
    } else out.push(block(b, parentSpan));
  }
  return out.join('\n');
}

// ---------- icons ----------

const ICONS = {
  LinkedIn:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.48 2.48 0 1 1 0 4.96 2.48 2.48 0 0 1 0-4.96zM3 9.75h3.96V21H3V9.75zm6.46 0h3.8v1.54h.05c.53-.95 1.82-1.95 3.75-1.95 4.01 0 4.75 2.5 4.75 5.76V21h-3.96v-5.3c0-1.26-.02-2.89-1.85-2.89-1.85 0-2.13 1.38-2.13 2.8V21H9.46V9.75z"/></svg>',
  GitHub:
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
};

// ---------- page shell ----------

const NAV = [
  ['index.html', 'Portfolio'],
  ['about.html', 'About'],
  ['contact-me.html', 'Contact'],
];

function page({ file, title, current, body }) {
  const navLinks = (indent) =>
    NAV.map(([h, label]) => `${indent}<a href="${h}"${h === current ? ' aria-current="page"' : ''}>${label}</a>`).join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title ? `${title} — ${site.name}` : site.name)}</title>
  <meta name="description" content="${esc(site.description)}">
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <div class="page">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header">
      <input type="checkbox" id="menu-toggle" class="menu-toggle-input" aria-controls="mobile-nav">
      <nav class="mobile-nav" id="mobile-nav" aria-label="Main">
        <ul>
${NAV.map(([h, label]) => `          <li><a href="${h}"${h === current ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n')}
        </ul>
      </nav>
      <label for="menu-toggle" class="menu-toggle">Menu</label>
      <div class="header-bar">
        <a href="index.html" class="site-title">${esc(site.name)}</a>
        <nav class="main-nav" aria-label="Main">
${navLinks('          ')}
        </nav>
      </div>
    </header>

    <main id="main">
${body}
    </main>

    <footer class="site-footer">
      ${site.socials
        .map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noreferrer" aria-label="${esc(s.label)}">${ICONS[s.label] ?? esc(s.label)}</a>`)
        .join('\n      ')}
    </footer>
  </div>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, file), html);
  return file;
}

// ---------- build ----------

const written = [];
const visible = content.projects.filter((p) => !p.hidden);
const bySlug = Object.fromEntries(content.projects.map((p) => [p.slug, p]));

// Remove pages from a previous build that no longer exist in the content
// (only files this script made: they contain the marker below).
const MARKER = '<link rel="stylesheet" href="css/styles.css">';
const keep = new Set(['index.html', 'about.html', 'contact-me.html', ...content.projects.map((p) => pageFile(p.slug))]);
for (const f of fs.readdirSync(ROOT)) {
  if (f.endsWith('.html') && !keep.has(f) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes(MARKER)) {
    fs.unlinkSync(path.join(ROOT, f));
    console.log(`removed old page ${f}`);
  }
}

// Home: the project grid.
written.push(
  page({
    file: 'index.html',
    current: 'index.html',
    body: `<h1 class="visually-hidden">Portfolio</h1>
<ul class="project-grid">
${visible
  .map(
    (p) => `  <li><a href="${pageFile(p.slug)}">
    <img src="${esc(src(p.thumbnail))}" alt="" width="1080" height="1080" loading="lazy">
    <span>${esc(p.title)}</span>
  </a></li>`,
  )
  .join('\n')}
</ul>`,
  }),
);

// About and Contact.
for (const [file, key, label] of [
  ['about.html', 'about', 'About'],
  ['contact-me.html', 'contact', 'Contact'],
]) {
  written.push(page({ file, title: label, current: file, body: blocks(content[key].blocks) }));
}

// Projects.
const order = (site.relatedOrder ?? []).filter((s) => bySlug[s] && !bySlug[s].hidden);
for (const p of visible) if (!order.includes(p.slug)) order.push(p.slug);

for (const p of content.projects) {
  const others = order.filter((s) => s !== p.slug).map((s) => bySlug[s]);
  const related = others.length
    ? `
<h2 class="block heading left section">${esc(site.relatedHeading)}</h2>
<ul class="related-grid">
${others
  .map(
    (o) => `  <li><a href="${pageFile(o.slug)}" title="${esc(o.title)}">
    <img src="${esc(src(o.thumbnail))}" alt="${esc(o.title)}" width="1080" height="1080" loading="lazy">
  </a></li>`,
  )
  .join('\n')}
</ul>`
    : '';
  written.push(
    page({
      file: pageFile(p.slug),
      title: p.title,
      body: `<h1 class="block heading">${esc(p.heading).replace(/\n/g, '<br>')}</h1>\n${blocks(p.blocks)}${related}`,
    }),
  );
}

console.log(`Built ${written.length} pages in ${ROOT}`);

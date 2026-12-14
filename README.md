# Kai Cheong Lu (Vicky): Portfolio

A plain HTML and CSS website. There's no framework, no JavaScript and nothing to install to view it.

**Every file inside the site uses a relative path**, so the folder works wherever you put it:
any folder on a web server, GitHub Pages, a USB stick, or just double-clicking `index.html`.
The only full web addresses are links to other websites (LinkedIn, Twitter, YouTube videos).

## What's in the folder

```
index.html            home page (project grid)
about.html            About
contact-me.html       Contact
<project>.html        one page per project (papertigers.html, sketchbook.html, ...)
css/styles.css        all styling; colors and fonts are variables at the top
fonts/                Julius Sans One, Jost and Mulish (free, SIL Open Font License)
images/               your images (filled in by the image script below)
tools/content.json    all text, image paths, videos and links
tools/build.mjs       regenerates the .html pages from content.json
tools/fetch-images.mjs one-time copy of your images out of Squarespace
.nojekyll             tells GitHub Pages to publish the files exactly as they are
```

## View it

Double-click `index.html`. That's it.

(YouTube videos may refuse to play when a page is opened straight from your disk. They play normally once the site is on a web server or GitHub Pages.)

## Two ways to edit

**A. Edit the HTML directly.** Open any `.html` file in a text editor and change it. Simple for small fixes.
If you choose this, don't run `tools/build.mjs` afterwards, because it would overwrite your edits.

**B. Edit `tools/content.json`, then regenerate the pages.** Better for adding projects or changing
the header, footer or layout everywhere at once. Needs [Node.js](https://nodejs.org) 18 or newer:

```bash
node tools/build.mjs
```

Each project in `content.json` looks like this:

```json
{
  "slug": "papertigers",                   // page file: papertigers.html
  "title": "Papercraft - Detroit Tigers",  // label under the thumbnail
  "heading": "Paper Tigers - Papercraft",  // big heading on the page
  "thumbnail": "images/paws.jpg",
  "hidden": false,                         // true hides it from the home grid
  "blocks": [ ... ]
}
```

Projects appear on the home page in the order listed. The "Other portfolio pieces" thumbnails
at the bottom of each project follow `site.relatedOrder`.

### Layout matches the original Squarespace site

Pages use the same 12-column grid as the original, with the same breakpoints:

- **Wider than 767px:** desktop layout, 100px side margins, content up to 1200px wide.
- **767px and narrower:** galleries and the home grid show 2 per row.
- **750px and narrower:** phone layout. 20px side margins, a MENU button, and side-by-side columns stack.

A page is a list of blocks:

| Block | Example |
| --- | --- |
| Heading | `{ "type": "heading", "text": "Player Avatars", "section": true }` (`section` adds space above; `"align": "left"`; `\n` makes a line break) |
| Text | `{ "type": "text", "paragraphs": ["First…", "Second…"], "align": "center" }` (`"size": "small"` for small text; paragraphs may contain `<a href="…">` and `<br>`) |
| List | `{ "type": "list", "items": ["One", "Two"], "ordered": true }` (bullets unless `ordered`) |
| Image | `{ "type": "image", "src": "images/a.jpg", "alt": "What it shows", "width": 1500, "height": 600 }` (optional: `"caption"`, `"crop": 1.5` for a 3:2 frame, `"maxWidth": 1000`) |
| Gallery | `{ "type": "gallery", "columns": 3, "crop": 1, "gap": 10, "rowGap": 44, "images": [ … ] }` (optional `"inset": 0.08` for padding around each image) |
| YouTube video | `{ "type": "video", "youtubeId": "mlrwAgD0Hw8" }` |
| Button | `{ "type": "button", "label": "Let’s Talk", "url": "/contact-me" }` |
| Row of columns | `{ "type": "row", "cols": [ { "span": 6, "blocks": [ … ] }, { "span": 6, "blocks": [ … ] } ] }` |

**Rows and columns.** Spans are out of 12 (`"span": 8, "offset": 2` is a centered column two-thirds wide).
Columns can contain more rows. On phones, columns stack in order.

**Fine-tuning space.** Any block can take `"spaceBefore"` and `"spaceAfter"` in pixels, plus
`"spaceBeforeMobile"` / `"spaceAfterMobile"` for phones. Normally blocks are 34px apart.

**Image sizes.** Keep `width` and `height` on images (the real pixel size of the file). The page uses
them to reserve the right space before images load.

Put new images in `images/` and refer to them as `images/your-file.jpg`.
To show an email link on the Contact page, fill in `"email"` under `"site"`.

## Before you cancel Squarespace: copy your images

The images still load from Squarespace's servers. Copy them into this folder once, on your computer:

```bash
node tools/fetch-images.mjs
```

It downloads all 106 images into `images/`, switches `content.json` to the local copies and rebuilds the
pages. It's safe to run again if any downloads fail. Then commit the `images/` folder and the pages.

## About the fonts

The original site used three Adobe fonts that only work on Squarespace. This version uses the closest
free fonts, with letter-spacing tuned so words come out the same width:

- Page headings: **Jost** in place of Futura PT.
- Small text and captions: **Mulish** in place of Proxima Nova.
- Navigation: **Mulish** in place of Bree.

The site title uses Julius Sans One, the same font as the original.

Large paragraphs use your browser's default serif font (Times on a Mac). That's what the original
site shows too: it asks for FF Meta, which never loads.

## Publish on GitHub Pages

1. Put these files in your repository (the repo root, or any folder inside it).
2. Repo **Settings > Pages > Build and deployment**: Source **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The site appears at `https://love2create.github.io/<repo>/`, plus the folder name if you placed it in one.
# portfolio2026

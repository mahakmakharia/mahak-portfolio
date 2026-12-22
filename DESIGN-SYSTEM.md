# Mahak teal site: design system

Every change should follow these rules. The live values sit at the end of `styles.css`, in the blocks marked "final word".

## Type
- **Fonts:** Geist (sans) for headings, titles and big numbers, Inter (sans) for everything else. No serif, no italics.
- **Geist (headings):**
  - H1 (landing) 72px, 64px on small laptops and iPad landscape, 56px on iPad portrait, 32px on phone 
  - H2 (section headings) 52px
  - H3 (project names, blog lead title) 40px
  - Numbers 56px
  - Item titles 21px (19px on phone)
  - Weight 400 everywhere
- **Sans:**
  - Labels (eyebrows) 11px caps, letter spacing .16em
  - Meta 13px (dates, read time, roles)
  - Small 14/22
  - Body 16/26 (15/24 on phone)
  - Buttons 16px, links 15px
- **Sans weights:** 400 for text, 500 for emphasis. Never 600 or more.
- **Letter spacing:** tighter on bigger type. -0.04em at 56 to 82px, -0.035em at 52px, -0.03em at 40px, -0.014em at 21px.

## Colour (same strength on light and dark surfaces)
- Headings: 100%
- Body: 58%
- Meta: 45%
- Labels: 36% (38% on dark)
- Filled feature icons: 22% (26% in dark mode)
- No pure white (#fff) anywhere. Page #f3f2ee, cards #f9f8f5, white text and buttons on dark #eeeeea.
- Accent: teal #1f9e88 in light mode, mint #5fe0c0 in dark mode. Used only for the timeline and small dots.

## Corners
- Cards, photo frames, grids: 22px (20px on phone)
- Images inside cards: 14px
- Navbar: 18px
- Buttons, back to top, toast: 12px
- Tags, switches: 8px
- Photo prints: 8px, with 4px on the photo

## Buttons
- One size everywhere: 48px tall, 24px each side, 16px text at weight 500, 12px corners.
- Primary: dark fill (white fill on dark surfaces).
- Secondary: 1.5px outline.
- A primary and secondary side by side are always the same width.

## Icons
- Always filled, never outlined.
- One pack: Remix Icon, fill style (github.com/Remix-Design/RemixIcon). Only the Substack, TypeScript, Elasticsearch and Nunjucks logos come from Simple Icons, because Remix does not have them.
- Interface icons 20px, social icons 18px.
- Tool logos are single colour, with no animation.

## Spacing
- Between sections: 200px, 150px on iPad, 110px on phone.
- Inside dark bands: 120px, 96px, 72px.
- Heading to content: 64px, 48px, 36px.
- Label to heading: 18px.

## Section headers
- A label (eyebrow) over a serif H2, centred.
- About is the one exception: it is left-aligned because it reads as a paragraph of text.

## Images
- Only her real photos and artwork, plus credited, openly licensed photos where nothing of hers exists. Right now that is just the Techfest photo, CC BY-SA 4.0.
- No photo repeats across sections.

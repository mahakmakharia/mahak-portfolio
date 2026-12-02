# Mahak Makharia, portfolio

Designed by Rhea Sharma. Plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Files
- `index.html`: all the page content and text
- `styles.css`: all the styling. The newest rules sit at the end, in blocks marked "final word", and they win over earlier ones
- `main.js`: the motion (aurora, project stack, journey loop, art drum, navbar)
- `js/`: the smooth scroll library (Lenis)
- `img/`: your photos and artwork
- `DESIGN-SYSTEM.md`: the type, colour, spacing and button rules, to keep new parts consistent

## Run it on your computer
Open the folder in a terminal and run:

```bash
npx serve .
```

Then open the address it prints.

## Put it live
1. On vercel.com, choose Add New, then Project, and import this repository.
2. Leave every setting as it is and deploy. No build command is needed.
3. In the project's Domains settings, add mahak.me.

Every push to `main` goes live on its own after that.

## Before going public
The site is hidden from search engines for now. To let Google find it:
- delete the `headers` block in `vercel.json`
- delete `<meta name="robots" content="noindex, nofollow">` near the top of `index.html`

## After editing CSS or JS
Bump the `?v=` number on `styles.css` and `main.js` in `index.html`, so browsers fetch the new files instead of an old copy.

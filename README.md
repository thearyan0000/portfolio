# Aryan Chaudhary — portfolio

A static rebuild of the Wix site (Selected Work, TouchDesigner Work, Stills, Bio).
It needs no build step or server and can be hosted free on GitHub Pages.

- **Films** play from Vimeo or YouTube embeds, so no video files are stored here.
- **Home** has a live WebGL feedback image (three.js) that you draw light into with the cursor.
  The same image runs down the left strip of every other page (it reacts to the cursor and to scrolling).
- **TouchDesigner Work** has a live particle field (three.js) that orbits when you drag it, scatters
  away from the cursor and morphs between Sphere, Ring and Wave.
- **All text, links and media** are in one file: `assets/js/content.js`.

## Put it online (GitHub Pages)

1. Create a repository on GitHub. Name it `<your-username>.github.io` to get the root address,
   or use any name (e.g. `portfolio`) to get `<username>.github.io/portfolio`.
2. Upload everything in this folder to the repository, including the empty `.nojekyll` file.
   You can drag and drop on github.com, or run:
   ```
   git init && git add . && git commit -m "Portfolio"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```
3. In the repository go to **Settings → Pages**. Under "Build and deployment" choose
   **Deploy from a branch**, select `main` and `/ (root)`, then click Save. The site is live in about a minute.
4. Custom domain (optional): enter it in Settings → Pages, then add the DNS records GitHub shows you.

## Edit content

Open `assets/js/content.js`, change it and commit.

| What | Where in content.js |
|---|---|
| Featured film | `work.featured` |
| Directed films / campaigns | `work.directed`, `work.campaigns` — `{ title, sub, vimeo: 'ID', year, ratio }` |
| TouchDesigner videos | `touch.pieces` |
| TouchDesigner experiment index | `touch.experiments` — `['Name', 'Mon 2026']`; `touch.files` = optional public link to project files |
| Code page (Index 00) | `code.projects` — text, features, links |
| Index 00 outputs | `code.projects[0].outputs` — `{ drive: 'FILE_ID', caption }` loads straight from Google Drive (keep the files shared as *Anyone with the link*), or `{ src: 'assets/img/index00/x.jpg' }` for a local file |
| Stills | `stills.items` |
| Bio photo | `assets/img/bio.jpg` |
| Email / socials | `contact` |

Thumbnails come from Vimeo automatically; add `poster: 'assets/img/x.jpg'` to use your own.
Add `?draft` to any address (e.g. `code.html?draft`) to see editing hints that visitors don't see.

**Videos with embedding switched off** (`embed: false` in content.js) show a "Watch on Vimeo" link instead of
a player. Right now that's Regenesis and Roster Hiring. To make them play on the site: on Vimeo open the video →
Settings → Privacy → *Where can this be embedded?* → Anywhere, then delete `embed: false` from content.js.

A Vimeo ID is the number in the link: `vimeo.com/1182803875` → `'1182803875'`.

**Vimeo privacy:** on each video, Settings → Privacy → *Where can this be embedded?* must be
"Anywhere", or list your GitHub Pages domain. Otherwise the player shows an error.

**More TouchDesigner pieces:** upload to Vimeo and add the ID to `touch.pieces`, or put a short silent
loop (H.264 MP4, under ~15 MB) in `assets/video/` and use `src: 'assets/video/name.mp4'`.

**Images** currently load from your Wix media library (`static.wixstatic.com`). They will break if
the Wix site is deleted. Download them, put them in `assets/img/` and update the paths.

## "Back end" — the contact form

GitHub Pages only serves files and can't run server code. The form posts to
[Formspree](https://formspree.io), which is free for 50 messages a month:

1. Sign up, create a form and copy its endpoint (`https://formspree.io/f/xxxxxx`).
2. Paste the endpoint into `contact.formspree` in `content.js`.

Messages then arrive by email. Without an endpoint, the form opens the visitor's mail app
addressed to `contact.email`.

## Files

```
index.html            home — live hero
work.html             Selected Work — featured film, directed, campaigns
touchdesigner.html    live particle field, TD videos, experiment index
code.html             Code — Index 00 (live, launchable) + outputs
stills.html           stills gallery + lightbox
bio.html              bio, selections, contact form
assets/js/content.js  ← all content
assets/js/site.js     nav, page rendering, lightbox, form
assets/js/hero.js     home WebGL feedback shader
assets/js/field.js    TouchDesigner-page particle field
assets/css/site.css   all styles
```

three.js 0.170.0 loads from the jsDelivr CDN through the import map in `index.html` and `touchdesigner.html`.

## Preview locally

The pages use JavaScript modules, which don't load from a double-clicked file. Run a local server instead:
`python3 -m http.server` in this folder, then open http://localhost:8000.

## Bio camera (assets/camera)

The 3D camera on the Bio page is a self-contained page (`assets/camera/index.html`) built with the
see-through skill (MIT, github.com/Mariaareadne1/see-through) from `assets/camera/aryan-camera.js`.
It loads three.js 0.185.1 from jsDelivr and sits in an iframe so it never clashes with the site's own three.js.

Controls: drag to turn · A wind · S shutter · D speed · F focus · G aperture · B back · T timer · E explode.
"Parts" lists every component; the slider takes it apart.

To rebuild after editing `aryan-camera.js` (needs the skill cloned to ~/.claude/skills/see-through):

    node ~/.claude/skills/see-through/scripts/build.mjs assets/camera/aryan-camera.js assets/camera/index.html

## Index 00 outputs: speed

Grid tiles load a 600 px WebP from Drive (`=w600-rw`); the 1800 px version loads only in the viewer.
Each output carries `ratio: '600/H'` so its dark placeholder already has the right shape before the image
arrives. For a new piece, add `{ drive: 'FILE_ID', caption: 'Piece 31', ratio: '600/H' }` where H is the
image height when scaled to 600 px wide (or leave ratio out and the tile sizes itself on load).

## Contact form

Put your address in `content.js → contact.email`. That is all: the form sends through FormSubmit (no account).
The very first message triggers a one-time "Activate form" email from FormSubmit to that address — click it once,
and every message after that lands in your inbox. Your email also appears under "Elsewhere" on Bio.
(Prefer Formspree? Paste its endpoint into `contact.formspree`; it takes priority.)

## Stills

Stills live in `assets/img/stills/` (01.jpg … 08.jpg, max 2000 px) and are listed in `content.js → stills.items`
as `{ src: 'assets/img/stills/09.jpg', ratio: 'W/H' }`. To add one: drop the file in that folder and add a line.
Nothing on the site loads from Wix any more.

## Process page (process.html)

Treatments, moodboards and references. Images live in `assets/img/process/` (1800 px for the page and viewer,
`-full.jpg` 4000 px versions for the "Full size" link). Entries are in `content.js → process.items`:
`{ title, kind, text, film: 'work.html', images: [ { src, ratio: 'W/H', full, caption } ] }`.
To add a board: export it as a PNG/JPG, resize to 1800 px wide (and 4000 px for full size), add an entry.

## Custom cover for a film

Any film can take `poster: 'assets/img/whatever.jpg'` (or a full image URL) to override its Vimeo thumbnail —
useful for Kaffeine, whose Vimeo thumbnail is blank. Setting a thumbnail on Vimeo itself works too.

## Custom domain (optional)

1. Buy a domain (e.g. aryanchaudhary.com) from any registrar.
2. GitHub repo → Settings → Pages → Custom domain → type the domain → Save (GitHub adds a CNAME file).
3. At the registrar, add DNS: four A records for @ → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153,
   and a CNAME for www → thearyan0000.github.io. Then tick "Enforce HTTPS" once it appears.

## Link previews (WhatsApp, LinkedIn, email)

Every page points its preview to `assets/img/share.jpg` (1200×630) at
`https://thearyan0000.github.io/portfolio/`. If your repository is not named `portfolio`
(or you add a custom domain), replace that address in the `og:url`, `og:image` and `twitter:image`
lines at the top of each .html file — previews need the full address.

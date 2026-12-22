/* Renders every page from assets/js/content.js. No build step. */
(() => {
  const S = window.SITE;
  const page = document.body.dataset.page;
  if (new URLSearchParams(location.search).has('draft')) document.body.classList.add('draft');
  const $ = (q, el = document) => el.querySelector(q);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ext = (h, t) => `<a href="${esc(h)}" target="_blank" rel="noopener">${t} ↗</a>`;

  /* ── chrome: name box + nav box ── */
  const links = [['work.html', 'Selected Work', 'work'], ['process.html', 'Process', 'process'], ['touchdesigner.html', 'TouchDesigner Work', 'touch'], ['code.html', 'Code', 'code'], ['stills.html', 'Stills', 'stills'], ['bio.html', 'Bio', 'bio']];
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="chrome" id="chrome">
      <a class="box name" href="index.html">${esc(S.name)}</a>
      <button class="menu" id="menu" aria-expanded="false" aria-controls="nav">Menu</button>
      <nav class="box" id="nav">${links.map(([h, t, k]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
    </header>`);
  if (page !== 'home') $('main').insertAdjacentHTML('beforebegin', '<canvas id="side" aria-hidden="true"></canvas>');
  // left column: panels start 5px under the name + nav boxes, whatever their rendered height
  const setChrome = () => { const c = $('#chrome'); if (c) document.documentElement.style.setProperty('--chrome-b', Math.round(c.getBoundingClientRect().bottom) + 'px'); };
  setChrome(); addEventListener('resize', setChrome); if (document.fonts) document.fonts.ready.then(setChrome);
  const setMenu = o => { $('#chrome').classList.toggle('open', o); $('#menu').setAttribute('aria-expanded', o); $('#menu').textContent = o ? 'Close' : 'Menu'; };
  $('#menu').onclick = e => { e.stopPropagation(); setMenu(!$('#chrome').classList.contains('open')); };
  document.addEventListener('pointerdown', e => { if ($('#chrome').classList.contains('open') && !e.target.closest('#chrome')) setMenu(false); });
  const C = S.contact;
  document.body.insertAdjacentHTML('beforeend', `<footer><span>© ${S.year} by ${esc(S.name)}.</span><span>${[['Vimeo', C.vimeo], ['GitHub', C.github], ['Instagram', C.instagram]].filter(x => x[1]).map(([l, u]) => ext(u, l)).join('')}</span></footer>`);

  /* ── Vimeo thumbnails (fetched once, cached) ── */
  const thumbs = () => document.querySelectorAll('img[data-vimeo]').forEach(async img => {
    const id = img.dataset.vimeo, key = 'vt:' + id;
    let url = null; try { url = localStorage.getItem(key); } catch {}
    if (!url) {
      try {
        const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + id)}&width=1280`);
        const d = await r.json(); url = (d.thumbnail_url || '').replace(/-d_\d+(x\d+)?/, '-d_1280');
        try { localStorage.setItem(key, url); } catch {}
      } catch { return; }
    }
    if (url) { img.src = url; img.onload = () => img.classList.add('in'); }
  });
  const pic = (o, w) => o.drive ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(o.drive)}=w${w}-rw` : (o.src || o);   // -rw: WebP
  const poster = it => it.poster ? `<img src="${esc(it.poster)}" alt="" loading="lazy" class="in">` : it.vimeo ? `<img data-vimeo="${esc(it.vimeo)}" alt="" loading="lazy">` : '';

  /* ── embeds ── */
  const embed = (it, { autoplay = false } = {}) => {
    if (it.vimeo) return `<iframe src="https://player.vimeo.com/video/${encodeURIComponent(it.vimeo)}?${autoplay ? 'autoplay=1&' : ''}title=0&byline=0&portrait=0&dnt=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.title)}"></iframe>`;
    if (it.youtube) return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(it.youtube)}?${autoplay ? 'autoplay=1&' : ''}rel=0&modestbranding=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(it.title)}"></iframe>`;
    if (it.src) return `<video src="${esc(it.src)}"${it.poster ? ` poster="${esc(it.poster)}"` : ''} ${autoplay ? 'autoplay' : ''} muted loop playsinline controls preload="metadata"></video>`;
    return '';
  };
  const watch = it => it.vimeo ? `https://vimeo.com/${it.vimeo}` : it.youtube ? `https://youtu.be/${it.youtube}` : '';

  /* ── lightbox (films, stills, outputs) ── */
  let LB = null;
  const lightbox = (list, kind) => {
    if (!$('#lb')) document.body.insertAdjacentHTML('beforeend', `
      <div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Viewer">
        <div class="bar"><span id="lb-n"></span><button id="lb-x" aria-label="Close">✕</button></div>
        <div class="stage"><button class="arrow" id="lb-p" aria-label="Previous">‹</button><div class="media" id="lb-m"></div><button class="arrow" id="lb-nx" aria-label="Next">›</button></div>
        <div class="meta" id="lb-meta"></div>
      </div>`);
    const show = i => {
      LB.i = (i + list.length) % list.length; const it = list[LB.i], m = $('#lb-m');
      $('#lb-n').textContent = `${pad(LB.i + 1)} / ${pad(list.length)}`;
      if (kind === 'image') {
        const src = typeof it === 'string' ? it : pic(it, 1800);
        m.className = 'media free'; m.innerHTML = `<img src="${esc(src)}" alt="">`;
        $('#lb-meta').innerHTML = `<b>${esc(it.caption || pad(LB.i + 1))}</b>${it.full ? ext(it.full, 'Full size') : ''}`;
        return;
      }
      m.className = 'media'; m.style.aspectRatio = it.ratio && it.ratio !== '16/9' ? it.ratio : '';
      m.innerHTML = it.embed === false
        ? `<div class="blocked">${poster(it)}<p>This film plays on Vimeo.<br>${ext(watch(it), 'Watch on Vimeo')}</p></div>`
        : embed(it, { autoplay: true });
      thumbs();
      $('#lb-meta').innerHTML = `<b>${esc(it.title)}</b><span>${esc(it.sub)}${it.year ? ' · ' + esc(it.year) : ''}</span>${watch(it) ? ext(watch(it), 'Go to link') : ''}`;
    };
    const close = () => { $('#lb').classList.remove('open'); $('#lb-m').innerHTML = ''; document.body.style.overflow = ''; LB.back?.focus(); LB = null; };
    return i => {
      LB = { i, back: document.activeElement }; $('#lb').classList.add('open'); document.body.style.overflow = 'hidden'; show(i);
      $('#lb-x').onclick = close; $('#lb-p').onclick = () => show(LB.i - 1); $('#lb-nx').onclick = () => show(LB.i + 1);
      document.onkeydown = e => { if (!LB) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(LB.i + 1); if (e.key === 'ArrowLeft') show(LB.i - 1); };
      $('#lb-x').focus();
      const st = $('#lb .stage'); let t0 = null;
      st.ontouchstart = e => { if (e.touches.length === 1) t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
      st.ontouchend = e => { if (!t0 || !LB) return; const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y; t0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(LB.i + (dx < 0 ? 1 : -1));
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) close(); };
    };
  };
  const tile = (it, i, n) => `
    <button class="tile" data-i="${i}">
      <div class="im" style="aspect-ratio:${esc(it.ratio || '16/9')}">${poster(it)}${it.embed === false ? '<span class="out">Vimeo ↗</span>' : ''}</div>
      <div class="cap"><span>${esc(it.title)}</span><span>${n ?? pad(i + 1)}</span></div>
      <div class="sub">${esc(it.sub)}${it.year ? ' · ' + esc(it.year) : ''}</div>
    </button>`;
  const bindTiles = (root, open, offset = 0) => root.querySelectorAll('.tile').forEach(t => t.onclick = () => open(+t.dataset.i + offset));

  const main = $('main');

  /* ── HOME ── */
  if (page === 'home') {
    main.insertAdjacentHTML('beforeend', `<div class="panel"><h1>${esc(S.role).replace(', ', ',<br>')}</h1></div>`);
  }

  /* ── SELECTED WORK ── */
  if (page === 'work') {
    const W = S.work, F = W.featured;
    const all = [F, ...W.directed, ...W.campaigns];
    main.innerHTML = `
      <section class="wk-head"><h1>${esc(W.title)}</h1><p>${esc(W.subtitle)}</p></section>
      <section class="sec">
        <div class="feat">
          <button class="feat-im" data-i="0" aria-label="Play ${esc(F.title)}">${poster(F)}<span class="play">Play film</span></button>
          <div class="feat-tx">
            <h2>${esc(F.title)}</h2>
            <p class="sub">${esc(F.sub)} · ${esc(F.year)}</p>
            <p>${esc(F.text)}</p>
          </div>
        </div></section>
      <section class="sec"><div class="sec-h"><h2>Directed</h2></div>
        <div class="tiles t3" id="g-dir">${W.directed.map((it, i) => tile(it, i, pad(i + 2))).join('')}</div></section>
      <section class="sec"><div class="sec-h"><h2>Campaigns</h2></div>
        <div class="tiles t4" id="g-cam">${W.campaigns.map((it, i) => tile(it, i, pad(i + 2 + W.directed.length))).join('')}</div></section>
      <section class="vision"><h2>${esc(W.vision.title)}</h2><p class="prose">${esc(W.vision.text)}</p></section>
      <section class="approach"><h2>${esc(W.approach.title)}</h2><p class="prose">${esc(W.approach.text)}</p></section>`;
    const open = lightbox(all, 'film');
    main.querySelectorAll('.feat [data-i]').forEach(b => b.onclick = () => open(0));
    bindTiles($('#g-dir'), open, 1);
    bindTiles($('#g-cam'), open, 1 + W.directed.length);
  }

  /* ── TOUCHDESIGNER ── */
  if (page === 'touch') {
    const T = S.touch, X = T.experiments;
    const cols = 4, per = Math.ceil(X.length / cols);
    main.innerHTML = `
      <section class="td-intro">
        <div><h1>${esc(T.title)}</h1><p>${T.text.map(esc).join('<br>')}</p></div>
      </section>
      <section class="field" id="field" aria-label="Interactive particle field">
        <canvas id="fieldc"></canvas>
        <div class="hud"><span></span>
          <div class="modes" id="modes"><button data-m="0" aria-pressed="true">Sphere</button><button data-m="1" aria-pressed="false">Ring</button><button data-m="2" aria-pressed="false">Wave</button></div></div>
      </section>
      <section class="sec"><div class="sec-h"><h2>Selected Pieces</h2><span>${pad(T.pieces.length)}</span></div>
        <div class="td-grid" id="g-td">${T.pieces.map((it, i) => tile(it, i)).join('')}</div></section>
      <section class="sec"><div class="sec-h"><h2>Experiment Index</h2><span>${T.files ? ext(T.files, 'Project files') : pad(X.length)}</span></div>
        <div class="xindex">${Array.from({ length: cols }, (_, c) => `<ol start="${c * per + 1}">${X.slice(c * per, (c + 1) * per).map(([n, d]) => `<li><span>${esc(n)}</span><i>${esc(d)}</i></li>`).join('')}</ol>`).join('')}</div>
      </section>`;
    bindTiles($('#g-td'), lightbox(T.pieces, 'film'));
  }

  /* ── CODE ── */
  if (page === 'code') {
    const K = S.code;
    main.innerHTML = `
      <section class="wk-head"><h1>${esc(K.title)}</h1></section>
      ${K.projects.map((p, pi) => `
      <section class="proj">
        <div class="launch" id="launch-${pi}">
          ${p.coverVideo ? `<video src="${esc(p.coverVideo)}" poster="${esc(p.cover)}" autoplay muted loop playsinline preload="auto" aria-label="${esc(p.title)} intro" class="in"></video>` : `<img src="${esc(p.cover)}" alt="${esc(p.title)} output" class="in">`}
          <button class="go" data-url="${esc(p.url)}">Launch ${esc(p.title)} here</button>
        </div>
        <div class="proj-tx">
          <h2>${esc(p.title)}</h2>
          <p>${esc(p.text)}</p>
          <ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
          <p class="links">${ext(p.url, 'Open full screen')}${p.source ? ext(p.source, 'Source') : ''}</p>
        </div>
      </section>
      ${p.wall ? `<section class="sec"><div class="sec-h"><h2>Wall view</h2></div>
        <figure class="wall"><img src="${esc(p.wall.src)}" srcset="${esc(p.wall.small)} 1200w, ${esc(p.wall.src)} 2400w" sizes="(max-width: 760px) 100vw, 75vw" alt="${esc(p.title)} wall view: a finished piece hung on a marble wall" loading="lazy" decoding="async" style="aspect-ratio:${esc(p.wall.ratio)}" onload="this.classList.add('in')"><figcaption>${esc(p.wall.text)}</figcaption></figure>
      </section>` : ''}
      <section class="sec"><div class="sec-h"><h2>${esc(p.title)} Outputs</h2><span>${pad(p.outputs.length)}</span></div>
        <div class="masonry outs" data-p="${pi}">${p.outputs.map((o, i) => `
          <button class="tile" data-i="${i}"><div class="im" style="aspect-ratio:${o.ratio ? esc(o.ratio) : 'auto'}"><img src="${esc(pic(o, 600))}" alt="${esc(p.title)} output ${i + 1}" loading="lazy" decoding="async" width="600" onload="this.classList.add('in')"></div>
          <div class="cap"><span>${esc(o.caption)}</span><span>${pad(i + 1)}</span></div></button>`).join('')}
          <div class="add">Export from ${esc(p.title)}, put it in Drive or assets/img/index00/, list it in content.js</div>
        </div>
      </section>`).join('')}`;
    const phone = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
    if (phone) main.querySelectorAll('.go').forEach(b => b.textContent = b.textContent.replace(/ here$/, '') + ' ↗');
    main.querySelectorAll('.go').forEach(b => b.onclick = () => {
      if (phone) { window.open(b.dataset.url, '_blank', 'noopener'); return; }
      const box = b.parentNode;
      box.innerHTML = `<iframe src="${esc(b.dataset.url)}" title="Index 00" allow="fullscreen; clipboard-write" loading="eager"></iframe>`;
      box.classList.add('live');
    });
    main.querySelectorAll('.outs').forEach(g => bindTiles(g, lightbox(K.projects[+g.dataset.p].outputs, 'image')));
  }

  /* ── STILLS ── */
  /* ── PROCESS ── */
  if (page === 'process') {
    const P = S.process, gal = [];
    main.innerHTML = `
      <section class="wk-head"><h1>${esc(P.title)}</h1><p>${esc(P.subtitle)}</p></section>
      ${P.items.map((it, i) => `
      <section class="sec pc">
        <header class="pc-h">
          <span class="k">${pad(i + 1)}</span>
          <div><h2>${esc(it.title)}</h2><p class="kind">${esc(it.kind)}</p></div>
          <div><p class="tx">${esc(it.text)}</p>
            <p class="lk">${it.film ? `<a href="${esc(it.film)}">See the work →</a>` : ''}${(it.images.find(m => m.full) ? ext(it.images.find(m => m.full).full, 'Full size') : '')}</p></div>
        </header>
        <div class="pc-im">${it.images.map(m => { const g = gal.push(m) - 1; return `
          <button class="pc-b" data-g="${g}" aria-label="Open ${esc(m.caption || it.title)}" style="aspect-ratio:${esc(m.ratio || 'auto')}${m.w ? `;max-width:${esc(m.w)}` : ''}">
            <img src="${esc(pic(m, 1800))}" alt="${esc(m.caption || it.title)}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
          </button>`; }).join('')}</div>
      </section>`).join('')}`;
    const open = lightbox(gal, 'image');
    main.querySelectorAll('.pc-b').forEach(b => b.onclick = () => open(+b.dataset.g));
  }

  if (page === 'stills') {
    const St = S.stills;
    main.innerHTML = `<div class="st"><aside><h1>${esc(St.title)}</h1><p>${esc(St.text)}</p><p class="k">${pad(St.items.length)} stills</p></aside>
      <div class="st-list">${St.items.map((it, i) => `<button class="st-item" data-i="${i}"><img src="${esc(pic(it, 1800))}" alt="Still ${i + 1}" loading="lazy" decoding="async"${it.ratio ? ` style="aspect-ratio:${esc(it.ratio)}"` : ''}><span>${pad(i + 1)}</span></button>`).join('')}</div></div>`;
    const open = lightbox(St.items, 'image');
    main.querySelectorAll('.st-item').forEach(b => b.onclick = () => open(+b.dataset.i));
  }

  /* ── BIO ── */
  if (page === 'bio') {
    const B = S.bio;
    main.innerHTML = `
      <div class="bio">
        <div class="nm"><h1>${S.name.split(' ').map(esc).join('<br>')}</h1>
          <dl class="facts"><dt>Based</dt><dd>Dehradun, India</dd></dl></div>
        <div class="bio-main">
          <figure class="pic"><img src="${esc(B.image)}" alt="${esc(B.imageCaption)}" onerror="this.parentNode.style.display='none'"></figure>
          <section class="cam" aria-label="AC-26 camera">
            <iframe src="assets/camera/index.html?v=20261223" title="AC-26 camera. Drag to turn, E to take it apart." loading="lazy" allow="autoplay"></iframe>
            <button class="cam-tap" type="button" aria-label="Use the 3D camera"><span>Tap to play with the camera</span></button>
            <button class="cam-done" type="button">Done</button>
          </section>
          <div class="bio-cols">
            <p class="txt">${esc(B.text)}</p>
            <div class="lists">
              <div><h3>Education</h3><ul>${B.education.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
              <div><h3>Official Selects</h3><ul>${B.selects.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
              <div><h3>Elsewhere</h3><ul class="plain">${[['Vimeo', C.vimeo], ['GitHub', C.github], ['Instagram', C.instagram]].filter(x => x[1]).map(([l, u]) => `<li>${ext(u, l)}</li>`).join('')}${C.email ? `<li><a href="mailto:${esc(C.email)}" title="${esc(C.email)}">Email ↗</a></li>` : ''}</ul></div>
            </div>
          </div>
          <section class="contact"><h3>Contact Me</h3>
            <form id="cf" novalidate>
              <label>First name *<input id="f-first" name="first_name" required autocomplete="given-name"></label>
              <label>Last name *<input id="f-last" name="last_name" required autocomplete="family-name"></label>
              <label>Email *<input id="f-email" name="email" type="email" required autocomplete="email"></label>
              <label>Phone<input id="f-phone" name="phone" type="tel" autocomplete="tel"></label>
              <label class="wide">Message<textarea id="f-msg" name="message"></textarea></label>
              <input type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">
              <div class="wide row"><button class="send" type="submit">Submit</button><p class="msg" id="cf-msg" role="status"></p></div>
            </form>
          </section>
        </div>
      </div>`;
    // Pause the left strip while the camera is being used (hovered, or focused for keyboard control)
    { const cam = $('.cam'), b = document.body; let over = false, inside = false;
      const set = () => { b.dataset.stripPause = (over || inside) ? '1' : '0'; };
      if (cam) {
        $('.cam-tap').onclick = () => cam.classList.add('on');
        $('.cam-done').onclick = () => cam.classList.remove('on');
        cam.addEventListener('mouseenter', () => { over = true; set(); });
        cam.addEventListener('mouseleave', () => { over = false; set(); });
        addEventListener('blur', () => setTimeout(() => { inside = document.activeElement?.tagName === 'IFRAME'; set(); }));
        addEventListener('focus', () => { inside = false; set(); });
      } }
    // "Back end": Formspree if contact.formspree is set; else FormSubmit to contact.email (no account); else mail app.
    $('#cf').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, m = $('#cf-msg');
      if (!f.checkValidity()) { m.textContent = 'Please fill in your name and a valid email.'; return; }
      const d = Object.fromEntries(new FormData(f));
      if (C.formspree) {
        m.textContent = 'Sending…';
        try { const r = await fetch(C.formspree, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(f) }); if (!r.ok) throw 0; f.reset(); m.textContent = 'Thanks — your message was sent.'; }
        catch { m.textContent = 'Could not send right now. Please try again later.'; }
      } else if (C.email) {
        // FormSubmit: no account needed. The first message sends a one-time "activate" email to C.email.
        m.textContent = 'Sending…';
        try {
          const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(C.email)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ name: d.first_name + ' ' + d.last_name, email: d.email, phone: d.phone || '', message: d.message || '', _subject: 'Portfolio message from ' + d.first_name + ' ' + d.last_name, _template: 'table', _honey: d._honey || '' }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || j.success === 'false' || j.success === false) throw 0;
          f.reset(); m.textContent = 'Thanks — your message was sent.';
        } catch { m.textContent = 'Opening your mail app instead…'; setTimeout(() => { location.href = mail(); }, 600); }
      } else m.textContent = 'Contact form is not connected yet.';
    };
    const mail = () => { const f = $('#cf'), d = Object.fromEntries(new FormData(f)); return `mailto:${C.email}?subject=${encodeURIComponent('Hello from ' + d.first_name + ' ' + d.last_name)}&body=${encodeURIComponent((d.message || '') + '\n\n' + d.email + (d.phone ? ' · ' + d.phone : ''))}`; };
  }

  thumbs();
})();

/* ─────────────────────────────────────────────────────────────
   ALL SITE CONTENT LIVES HERE. Edit this file, commit, push — done.

   Films/videos:  vimeo: 'ID'   (the number in vimeo.com/1182803875)
                  youtube: 'ID' or src: 'assets/video/loop.mp4' also work.
   Thumbnails are fetched from Vimeo automatically. To use your own, add poster: 'assets/img/x.jpg'.
   ratio: '16/9' | '1/1' | '4/5' | '3/2' … sets the tile shape.
   embed: false  → for videos whose Vimeo privacy blocks embedding; the tile links out to Vimeo instead.
                    Fix in Vimeo: video → Settings → Privacy → "Where can this be embedded?" → Anywhere,
                    then delete the embed:false line.
   ───────────────────────────────────────────────────────────── */

window.SITE = {
  name: 'Aryan Chaudhary',
  role: 'Director, Audio/Visual Experimentalist',
  year: 2026,

  contact: {
    email: 'chaudharyaryan1503@gmail.com',            // e.g. 'you@domain.com'
    formspree: '',        // e.g. 'https://formspree.io/f/xxxxxx' — makes the contact form send email
    vimeo: 'https://vimeo.com/user208040911',
    github: 'https://github.com/thearyan0000',
    instagram: ''
  },

  /* ── Selected Work ── */
  work: {
    title: 'Directed Works',
    subtitle: 'Experimental Directorial Showcase | 2023-2026',
    featured: {
      title: 'STRANGER/GYAMBO', sub: 'Experimental Short Film · Director', vimeo: '1182803875', year: '2026',
      text: 'Debut narrative short, produced for Esports IITR. Official Selection, Call Sheet by Montage 2026.'
    },
    directed: [
      { title: 'GULLY LABS', sub: 'Product Film · 3D / Gaussian Splatting', vimeo: '1201725853', year: '2026' },
      { title: 'UNDERSTANDING ABSTRACT EP1', sub: 'Film', vimeo: '1086141922', year: '2025' },
      { title: 'ARCADE', sub: 'Film', vimeo: '1046480313', year: '2025' }
    ],
    campaigns: [
      { title: 'ACT 1: STORM BEFORE THE CALM', sub: 'Campaign Film · VFX, SFX', vimeo: '1222627759', year: '2026', ratio: '3/2' },
      { title: 'WE ARE THE GAMERS', sub: 'Esports Campaign · Creative Direction', vimeo: '1045447307', year: '2025' },
      { title: 'REGENESIS', sub: 'Esports IITR', vimeo: '1145042988', year: '2025', embed: false },
      { title: 'RESURRECTION 3D', sub: 'Esports IITR · 3D Video', vimeo: '1105733674', year: '2025' },
      { title: 'ROSTER HIRING', sub: 'Esports IITR · Promo', vimeo: '1093688856', year: '2025', embed: false },
      { title: 'MOTION POSTER', sub: 'Esports IITR · Motion Poster', vimeo: '1112902658', year: '2025', ratio: '4/5' },
      { title: 'TRUSTBLOCK', sub: 'Motion Video', vimeo: '1105731235', year: '2025' },
      { title: 'BEHANCE', sub: 'Motion', vimeo: '1086335719', year: '2025' }
    ],
    vision: {
      title: 'The Directorial Vision',
      text: "Aryan Chaudhary's directorial work bridges the gap between raw emotion and calculated structural aesthetics. Each project is handled as a unique cinematic landscape, where minimalist storytelling meets high-impact visual design. From sweeping documentaries to experimental music visuals, the focus remains on pushing the limits of professional film production through innovation, rhythmic precision, and a deep understanding of light and shadow."
    },
    approach: {
      title: 'Approach',
      text: "My directorial approach is anchored in the synergy between visual experimentalism and raw emotional narrative. I believe that every frame is a canvas for innovation, pushing the boundaries of traditional filmmaking to create immersive audio-visual experiences that resonate on a primal level. From structured grid aesthetics to high-contrast cinematic storytelling, my work seeks to challenge the viewer's perception and redefine the professional landscape of video production."
    }
  },

  /* ── TouchDesigner Work ── */
  touch: {
    title: 'Live Visual Projects',
    text: ['Real-time explorations in light, texture, motion, and generative systems.',
           'Interactive works built in TouchDesigner, shaped by rhythm and response.'],
    tools: 'TouchDesigner · GLSL · After Effects · 3D Gaussian Splatting',
    pieces: [
      { title: 'Nitrous — LED Stage System', sub: 'TouchDesigner · GLSL · audio-reactive', src: 'assets/video/td-nitrous.mp4', poster: 'assets/img/td/nitrous.jpg', ratio: '16/9' },
      { title: 'Chemical Growth', sub: 'TouchDesigner · Laplacian growth, ink simulation', src: 'assets/video/td-chemical-growth.mp4', poster: 'assets/img/td/chemical-growth.jpg', ratio: '16/9' },
      { title: 'Metal Lace', sub: 'TouchDesigner · audio-reactive', src: 'assets/video/td-metal-lace.mp4', poster: 'assets/img/td/metal-lace.jpg', ratio: '1/1' },
      { title: 'Particle Field', sub: 'TouchDesigner · audio-reactive', src: 'assets/video/td-particles.mp4', poster: 'assets/img/td/particles.jpg', ratio: '1/1' },
      { title: 'Light Studies', sub: 'TouchDesigner · feedback, halation, grain', src: 'assets/video/td-oo-radio.mp4', poster: 'assets/img/td/oo-radio.jpg', ratio: '16/9' },
      { title: 'Point World', sub: 'TouchDesigner · point cloud', src: 'assets/video/td-point-cloud.mp4', poster: 'assets/img/td/point-cloud.jpg', ratio: '16/9' },
      { title: 'Black Hole', sub: 'TouchDesigner · GPU particles, bloom', src: 'assets/video/td-black-hole.mp4', poster: 'assets/img/td/black-hole.jpg', ratio: '1/1' },
      { title: 'Sun', sub: 'TouchDesigner · procedural', src: 'assets/video/td-sun.mp4', poster: 'assets/img/td/sun.jpg', ratio: '1/1' },
      { title: 'Spectrum Rings', sub: 'TouchDesigner · audio-reactive', src: 'assets/video/td-spectrum.mp4', poster: 'assets/img/td/spectrum.jpg', ratio: '1/1' },
      { title: 'Gestation', sub: 'TouchDesigner · generative', src: 'assets/video/td-gestation.mp4', poster: 'assets/img/td/gestation.jpg', ratio: '1/1' },
      { title: 'Procedural Terrain', sub: 'TouchDesigner · noise heightfield', src: 'assets/video/td-procedural-terrain.mp4', poster: 'assets/img/td/procedural-terrain.jpg', ratio: '1/1' },
      { title: 'Kaffeine Artwork', sub: 'TouchDesigner', vimeo: '1216815472', ratio: '1/1', poster: 'assets/img/kaffeine.jpg' },
      { title: 'Generative Visuals Breakdance', sub: 'TouchDesigner · MXM in After Effects', vimeo: '1208011657' },
      { title: 'Experimental Textures', sub: 'TouchDesigner', vimeo: '1206434808' },
      { title: 'Grittt Textures', sub: 'TouchDesigner', vimeo: '1216821087' },
      { title: 'Gully Labs Spec Ad', sub: 'TouchDesigner · After Effects · 3D Gaussian Splatting', vimeo: '1201725853' }
    ],
    // Experiment index — from the TouchDesigner project folder. [name, 'Mon 2026']
    files: '',   // optional: a public link to the project files (e.g. your Google Drive folder)
    experiments: [
      ['NITROUS LED Stage', 'Dec 2026'], ['OO Radio Light Studies', 'Dec 2026'], ['3D Face (Claude)', 'Dec 2026'],
      ['2D Gaussian Splat', 'Dec 2026'], ['9 Experiment Visuals', 'Dec 2026'], ['Claude Exp 2', 'Dec 2026'],
      ['Using Claude Code', 'Dec 2026'], ['Blue Lake', 'Oct 2026'], ['Slitscan', 'Oct 2026'],
      ['3D Time Displacement', 'Oct 2026'], ['Spectrum Visualisers — 3D Displace + Noise', 'Sep 2026'],
      ['Crazy Edge', 'Aug 2026'], ['Edge + Spike', 'Aug 2026'], ['Multiply Delay', 'Aug 2026'],
      ['Psychedelic Fish Tank', 'Aug 2026'], ['Generative Art', 'Aug 2026'], ['Acid Flower', 'Aug 2026'],
      ['Line Art', 'Aug 2026'], ['White Lines', 'Aug 2026'], ['Audio-Visual Study', 'Aug 2026'],
      ['Body Track', 'Aug 2026'], ['Audio Analysis Basics', 'Aug 2026'], ['Noise Texture', 'Aug 2026'],
      ['Gestation', 'Aug 2026'], ['Man Running Pixels', 'Aug 2026'], ['Kaffeine Cover', 'Aug 2026'],
      ['Break Dance', 'Jul 2026'], ['SunType', 'Jul 2026'], ['Cell', 'Jul 2026'], ['Oil Grittt', 'Jul 2026'],
      ['Oily', 'Jul 2026'], ['Audio Reactive Blocks', 'Jun 2026'], ['Procedural Terrain Generation', 'Jun 2026'],
      ['Audio Reactive', 'Jun 2026'], ['Black Hole — Stranger', 'Apr 2026']
    ]
  },

  /* ── Code ── */
  code: {
    title: 'Code',
    text: 'Tools for image-making, built for the browser.',
    projects: [
      {
        title: 'INDEX 00',
        sub: 'Material Studies — an experimental texture editor',
        url: 'https://index00.studio00.workers.dev/',
        cover: 'assets/img/index00/intro-poster.jpg',
        coverVideo: 'assets/video/index00-intro.mp4',
        status: 'Free to use',
        text: 'An experimental texture tool for artists, fashion designers, filmmakers and visual creatives. A space to draw, distort, explore materials and make unexpected textures, with a wall view that hangs your work on a canvas in a studio.',
        features: ['Mesh and lace drawing — Toilé, Cord, Esprit, Veil, Bloom, Snag, Embroider', 'Material canvases — linen, denim, leather, painted plaster, blueprint', 'Brushes — barbed wire, press, palette knife', 'Wall view — your art on a stretched canvas, move the light, export a render', 'Film grain, moiré, blend modes, image import, export'],
        // Outputs — from the Drive folder "Art Work". drive: 'FILE_ID' loads the image straight from Google Drive
        // (the file must stay shared as "Anyone with the link"). Local files work too: { src: 'assets/img/index00/x.jpg' }
        outputs: [
          { drive: '1kJH5EYA1CMaOZz5i4btXN6cMPvIei4jb', caption: 'Piece 01', ratio: '600/1068' },
          { drive: '1SLvZaNYT0ouHx3XK4xJiw7fbM6GI6RRO', caption: 'Piece 02', ratio: '600/1066' },
          { drive: '1RCOl_YBbGTd-vRUvUCIionqxdfrS4m6f', caption: 'Piece 03', ratio: '600/1066' },
          { drive: '1r7sIImiWgBj_ILbw2aotnP3vKuUxKwma', caption: 'Piece 04', ratio: '600/412' },
          { drive: '1AxfudlQ2xdk11YO3mz74N2tGl3gwLVRp', caption: 'Piece 05', ratio: '600/339' },
          { drive: '1IbMl3ty0uB4TLZGmoXi6sK33q0yy84SV', caption: 'Piece 06', ratio: '600/451' },
          { drive: '1fX6Hoiau2SCl6kf7ykA14JcaAI-3B0oa', caption: 'Piece 07', ratio: '600/337' },
          { drive: '1C1qyKWv5Y3cPfNZZCa1-0bQDpbbckwYZ', caption: 'Piece 08', ratio: '600/461' },
          { drive: '1dKpvAqtOnRJ26m0cOahR6-mxr2-2ZdWR', caption: 'Piece 09', ratio: '600/287' },
          { drive: '1s9vHCN0a8YZ5I6StFlA6sClkg42O7OaC', caption: 'Piece 10', ratio: '600/287' },
          { drive: '1avc2QmkeI2SBb4DjEc-oUhVsb7mFb4S-', caption: 'Piece 11', ratio: '600/287' },
          { drive: '1kpPk4L_cDLphcRQjs9V9o5eVrsF8qRLc', caption: 'Piece 12', ratio: '600/287' },
          { drive: '1-jAPFHcmdxET_czdgNnNTdiMqlwhdNMS', caption: 'Piece 13', ratio: '600/287' },
          { drive: '1tM-1PVFRqYgKz8BZ8ZmDqwEr8pqU8uRr', caption: 'Piece 14', ratio: '600/315' },
          { drive: '10u7pLlop1WS3QQqfMHl5Wo_lLALgj0Nf', caption: 'Piece 15', ratio: '600/337' },
          { drive: '1nhVcWiUojzyYoP5ec3GmGydVBug2PmWs', caption: 'Piece 16', ratio: '600/337' },
          { drive: '1oUgGBekx9Efx3Q3aw5K8nS6kwuZekaRd', caption: 'Piece 17', ratio: '600/1068' },
          { drive: '12ZPvDK1BY6oRKtdRUNh1imkWpVtZCkCH', caption: 'Piece 18', ratio: '600/320' },
          { drive: '1koud-BZZempLr8fScwm27nj49I53y-l3', caption: 'Piece 19', ratio: '600/337' },
          { drive: '1M9gxY8dLtjjU5JcBs3-2AhB_CxleW_wm', caption: 'Piece 20', ratio: '600/287' },
          { drive: '1B3Jb0BT_CdRWz1Nfb6LXa_WUMLavak58', caption: 'Piece 21', ratio: '600/287' },
          { drive: '1EXNd1nx13kJAyEbCThGdJBEUJSM0xE5j', caption: 'Piece 22', ratio: '600/287' },
          { drive: '1a8JNNJMMlRxJdZBWTwGKav2FMD_d5t37', caption: 'Piece 23', ratio: '600/287' },
          { drive: '1gnWQLnJmpng09y96d-LRCE86TGfxIu3J', caption: 'Piece 24', ratio: '600/423' },
          { drive: '1AAcUyeRF7t1yi9DokyLW1J9C7Hc1Q0fq', caption: 'Piece 25', ratio: '600/466' },
          { drive: '1WPh49Z4fCwXcylflDg7puqFMeRT67Ipt', caption: 'Piece 26', ratio: '600/1068' },
          { drive: '1Bjz5qT6qjac3-apbPqVPVe1Q2BoEVvIl', caption: 'Piece 27', ratio: '600/1068' },
          { drive: '1ETTAetotwuP64TLyr_KCKzbOUQvqdRUd', caption: 'Piece 28', ratio: '600/337' },
          { drive: '1u5QULSP9Np_UbcrPbvcOako0mEP_0Rg_', caption: 'Piece 29', ratio: '600/337' },
          { drive: '1Jy3Bi5eydJ-NDdl0mvLCMr4vIJOR0ZBP', caption: 'Piece 30', ratio: '600/337' }
        ]
      }
    ]
  },

  /* ── Stills ── */
  // PROCESS page — treatments, moodboards and references. Each item: title, kind, text, optional film link,
  // images [{ src, ratio, full? }] (full = large version for the "Full size" link).
  process: {
    title: 'Process',
    subtitle: 'Treatments, moodboards and references',
    items: [
      { title: 'STRANGER / GYAMBO', kind: 'Frames · Shot list · References', film: 'work.html',
        text: 'Frames from the film, and the boards it grew from: the visual journey, shot list, sauces and the art direction for the release.',
        images: [ { src: 'assets/img/process/stranger-frames.jpg', ratio: '1037/973', w: '68%', caption: 'Stranger / Gyambo — frames' },
                  { src: 'assets/img/process/stranger-refs.jpg', ratio: '1654/325', caption: 'Stranger / Gyambo — visual journey, shot list, references' } ] },
      { title: 'GULLY LABS', kind: "Director's treatment", film: 'work.html',
        text: 'Street culture, dance and graffiti meeting experimental digital art. Idea, look and feel, and references for motion, hustle, textures and sound.',
        images: [ { src: 'assets/img/process/gully-labs-treatment.jpg', full: 'assets/img/process/gully-labs-treatment-full.jpg', ratio: '1800/938', caption: "Gully Labs — director's treatment" } ] },
      { title: 'ACT I: STORM BEFORE THE CALM', kind: 'Visual effects moodboard', film: 'work.html',
        text: 'TouchDesigner techniques tested for the film: delayed video, displacement maps, slit-scan, body tracking and point-cloud trails.',
        images: [ { src: 'assets/img/process/act1-vfx-moodboard.jpg', full: 'assets/img/process/act1-vfx-moodboard-full.jpg', ratio: '1800/1080', caption: 'Act I — visual effects moodboard' } ] },
      { title: 'NARRATIVE BRAND FILM', kind: 'Treatment · Timeline · Pacing',
        text: 'A group takes an idea on the road. Gaussian splats trace the idea forming: incomplete perception, then association, then intention.',
        images: [ { src: 'assets/img/process/narrative-brand-film.jpg', full: 'assets/img/process/narrative-brand-film-full.jpg', ratio: '1800/1085', caption: 'Narrative brand film — treatment' } ] },
      { title: 'ESPORTS CAMPAIGN', kind: 'Ideation · Locations · Shot list',
        text: 'References, campus locations, shot list and the edit mapped line by line to the track.',
        images: [ { src: 'assets/img/process/esports-ideation.jpg', full: 'assets/img/process/esports-ideation-full.jpg', ratio: '1800/1183', caption: 'Esports campaign — ideation board' } ] },
      { title: 'INDEX 00', kind: 'Outputs board', film: 'code.html',
        text: 'Frames and garments run through Index 00 — mesh, lace and print-process textures.',
        images: [ { src: 'assets/img/process/index00-board.jpg', full: 'assets/img/process/index00-board-full.jpg', ratio: '1800/1221', caption: 'Index 00 — outputs board' } ] },
      { title: 'HIP-HOP SHORT', kind: 'Early sketch · In development',
        text: 'A retro-character piece about finding filmmaking through hip-hop: look, motion graphics, type and a first layout sketch.',
        images: [ { src: 'assets/img/process/hiphop-sketch.jpg', full: 'assets/img/process/hiphop-sketch-full.jpg', ratio: '1800/1111', caption: 'Hip-hop short — early sketch' } ] }
    ]
  },

  stills: {
    title: 'Stills Portfolio',
    text: "This gallery presents a curated selection of stills from Aryan's body of visual work. These images capture key moments and textures that define his artistic perspective within his broader creative portfolio.",
    items: [
      { src: 'assets/img/stills/01.jpg', ratio: '2000/1125' },
      { src: 'assets/img/stills/02.jpg', ratio: '2000/1125' },
      { src: 'assets/img/stills/03.jpg', ratio: '1643/924' },
      { src: 'assets/img/stills/04.jpg', ratio: '1080/1080' },
      { src: 'assets/img/stills/05.jpg', ratio: '1536/1536' },
      { src: 'assets/img/stills/06.jpg', ratio: '960/1280' },
      { src: 'assets/img/stills/07.jpg', ratio: '1280/720' },
      { src: 'assets/img/stills/08.jpg', ratio: '1920/1080' }
    ]
  },

  /* ── Bio ── */
  bio: {
    image: 'assets/img/bio.jpg',
    imageCaption: 'Stranger (Gyambo), 2026',
    text: 'Aryan Chaudhary is an Indian filmmaker, director, and audio-visual experimentalist from Dehradun, Uttarakhand. A graduate of the Indian Institute of Technology (IIT) Roorkee with a degree in Engineering Physics, he blends cinematic storytelling with experimental sound and visual design. His work explores themes of identity, youth, resilience, and self-discovery through atmospheric narratives and emotionally driven imagery. His directorial debut, Stranger (Gyambo), was produced for Esports IITR and was officially selected for the 2026 Call Sheet by Montage showcase. Inspired by music, contemporary culture, and independent cinema, Aryan continues to create films that prioritize mood, authenticity, and human emotion.',
    education: ['2022-2026 — Indian Institute of Technology Roorkee, Engineering Physics'],
    selects: ['STRANGER/GYAMBO — Official Selection, Call Sheet by Montage 2026']
  }
};

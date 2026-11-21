/* Procedural comic-bust portraits. Each character lists features ("name:arg:arg");
   each feature returns SVG (front layer) or {b, f} for behind-the-body and in-front layers. */
(function () {
  const O = "#0b0b12";                 // ink outline
  let UID = 0;
  const mir = s => s + `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
  const sw = (w = 3) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round"`;
  const clip = (c, inner) => `<g clip-path="url(#${c.id}-hc)">${inner}</g>`;
  const glow = c => `filter="url(#${c.id}-gl)"`;
  function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const NOSE = `<path d="M100 100 Q95 112 99 116 Q104 117 107 114" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;

  const HEADS = {
    round: `<ellipse cx="100" cy="96" rx="44" ry="54"/>`,
    wide:  `<path d="M50 96 Q50 40 100 40 Q150 40 150 96 Q152 140 126 152 Q100 160 74 152 Q48 140 50 96Z"/>`,
    big:   `<ellipse cx="100" cy="90" rx="68" ry="62"/>`,
    tall:  `<path d="M58 110 Q48 66 62 30 Q80 -4 100 -4 Q120 -4 138 30 Q152 66 142 110 Q140 146 100 154 Q60 146 58 110Z"/>`,
    skull: `<path d="M58 90 Q56 40 100 40 Q144 40 142 90 Q142 118 128 126 L124 148 Q100 156 76 148 L72 126 Q58 118 58 90Z"/>`,
    planet:`<circle cx="100" cy="100" r="80"/>`,
    none:  ``
  };

  const F = {
    /* ── eyes & faces ── */
    nose: () => NOSE,
    eyes: (c, p = "#1f2937") => mir(`<ellipse cx="82" cy="94" rx="8" ry="5.5" fill="#fff" ${sw(2)}/><circle cx="83" cy="94" r="3.2" fill="${p}"/><circle cx="84.2" cy="92.8" r="1" fill="#fff"/>`) + NOSE,
    angry: (c, col = O) => mir(`<path d="M68 80 L95 89 L94 84 L70 75Z" fill="${col}" stroke="${O}" stroke-width="1.5"/>`),
    brows: (c, col = O) => mir(`<path d="M70 83 Q82 76 94 82" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>`),
    lens: (c, col = "#fff") => mir(`<path d="M63 84 Q76 64 97 88 Q91 105 70 101 Q61 95 63 84Z" fill="${col}" ${sw(4)}/>`),
    lensBlack: (c, patch = O) => mir(`<path d="M57 82 Q76 61 99 86 Q95 109 65 105 Q53 96 57 82Z" fill="${patch}"/><path d="M68 87 Q78 76 92 89 Q88 98 74 97 Q66 94 68 87Z" fill="#fff"/>`),
    slits: (c, col = "#bfe9ff") => mir(`<path d="M68 88 L94 92 L92 98 L70 95Z" fill="${col}" stroke="${O}" stroke-width="1.5" ${glow(c)}/>`),
    glow: (c, col = "#fff") => mir(`<ellipse cx="82" cy="93" rx="9" ry="4.5" fill="${col}" ${glow(c)}/>`),
    visor: (c, col = "#ef4444") => `<rect x="55" y="82" width="90" height="19" rx="8" fill="#1f2937" ${sw(3)}/><rect x="61" y="86" width="78" height="10" rx="4" fill="${col}" ${glow(c)}/>`,
    goggles: (c, col = "#dc2626") => `<path d="M56 92 L144 92" stroke="${O}" stroke-width="6"/>` + mir(`<circle cx="81" cy="92" r="12" fill="${col}" ${sw(4)}/><circle cx="77" cy="88" r="3" fill="#fff" opacity=".7"/>`),
    venomEyes: (c, col = "#fff") => mir(`<path d="M55 97 Q58 62 99 84 Q92 92 86 101 Q76 113 65 109 Q56 105 55 97Z" fill="${col}" ${sw(2)}/>`),
    holes: (c, g = "#f97316") => mir(`<ellipse cx="82" cy="92" rx="10" ry="9" fill="#050505"/><circle cx="83" cy="93" r="3" fill="${g}" ${glow(c)}/>`) + `<path d="M95 112 L100 102 L105 112Z" fill="#050505"/>`,
    shades: () => `<path d="M58 86 L142 86 L140 92 Q133 105 116 102 Q106 100 104 92 L96 92 Q94 100 84 102 Q67 105 60 92Z" fill="#0a0a0a" ${sw(2)}/><path d="M67 90 L80 90" stroke="#fff" opacity=".5" stroke-width="2"/>` + NOSE,
    catEyes: (c, col = "#fde047") => mir(`<path d="M68 95 Q81 83 95 92 Q84 101 68 95Z" fill="${col}" ${sw(2)} ${glow(c)}/>`),
    domino: (c, col = O) => `<path d="M57 86 Q78 73 100 84 Q122 73 143 86 L139 101 Q120 107 100 97 Q80 107 61 101Z" fill="${col}" ${sw(2)}/>` + mir(`<ellipse cx="82" cy="91" rx="7" ry="4" fill="#fff"/><circle cx="83" cy="91" r="2.4" fill="#1f2937"/>`),
    gambitEyes: c => mir(`<ellipse cx="82" cy="94" rx="8" ry="5.5" fill="#0a0a0a" ${sw(2)}/><circle cx="83" cy="94" r="3" fill="#ef4444" ${glow(c)}/>`) + NOSE,
    /* ── mouths ── */
    smile: () => `<path d="M86 128 Q100 139 114 128" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
    smirk: () => `<path d="M87 131 Q103 135 115 124" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
    frown: () => `<path d="M88 134 Q100 126 112 134" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
    grin: () => `<path d="M79 123 Q100 148 121 123 Q100 132 79 123Z" fill="#fff" ${sw(2.5)}/><path d="M90 128 L90 137 M100 129 L100 140 M110 128 L110 137" stroke="${O}" stroke-width="1.5"/>`,
    roar: () => `<path d="M78 121 Q100 114 122 121 Q124 148 100 152 Q76 148 78 121Z" fill="#3b0a0a" ${sw(3)}/><path d="M80 122 L85 131 L90 121 L95 131 L100 120 L105 131 L110 121 L115 131 L120 122Z" fill="#fff"/><path d="M84 148 L88 141 L92 149 M108 149 L112 141 L116 148" fill="#fff"/>`,
    snarl: () => `<path d="M83 127 Q100 119 117 127 L115 135 Q100 130 85 135Z" fill="#fff" ${sw(2.5)}/><path d="M90 128 L91 136 M110 128 L109 136" stroke="${O}" stroke-width="1.5"/>`,
    teeth: () => `<rect x="80" y="122" width="40" height="14" rx="3" fill="#f5f0e6" ${sw(2)}/><path d="M86 122v14M93 122v14M100 122v14M107 122v14M114 122v14M80 129h40" stroke="${O}" stroke-width="1.2"/>`,
    fangs: (c, tongue = "#dc2626") => {
      const q = (t, y1) => { const a = 1 - t; return [a * a * 58 + 2 * a * t * 100 + t * t * 142, a * a * 116 + 2 * a * t * y1 + t * t * 116]; };
      let up = "", lo = "";
      for (let i = 0; i < 9; i++) {
        const t0 = i / 9, t1 = (i + 1) / 9, tm = (t0 + t1) / 2;
        const [x0, y0] = q(t0, 134), [x1, y1] = q(t1, 134), [xm, ym] = q(tm, 134);
        up += `M${x0} ${y0} L${xm} ${ym + 11} L${x1} ${y1}Z`;
        const [a0, b0] = q(t0, 168), [a1, b1] = q(t1, 168), [am, bm] = q(tm, 168);
        lo += `M${a0} ${b0} L${am} ${bm - 10} L${a1} ${b1}Z`;
      }
      return `<path d="M58 116 Q100 168 142 116 Q100 134 58 116Z" fill="#180000" ${sw(2)}/><path d="M94 136 Q116 150 104 162" fill="none" stroke="${tongue}" stroke-width="7" stroke-linecap="round"/><path d="${up}${lo}" fill="#fff" stroke="${O}" stroke-width=".8"/>`;
    },
    /* ── hair ── */
    hairShort: (c, col) => `<path d="M54 98 Q46 38 100 35 Q154 38 146 98 Q143 70 130 60 Q100 72 72 58 Q58 70 54 98Z" fill="${col}" ${sw()}/>`,
    hairLong: (c, col) => ({
      b: `<path d="M47 90 Q43 27 100 27 Q157 27 153 90 L161 174 Q140 180 132 160 L68 160 Q60 180 39 174Z" fill="${col}" ${sw()}/>`,
      f: `<path d="M54 100 Q46 35 100 33 Q154 35 146 100 Q140 66 118 56 Q96 70 66 64 Q56 78 54 100Z" fill="${col}" ${sw()}/>`
    }),
    hairSpiky: (c, col) => `<path d="M54 96 L47 62 L61 66 L59 39 L76 52 L82 27 L94 45 L104 22 L112 45 L126 27 L130 52 L145 41 L140 66 L153 62 L146 96 Q140 66 100 62 Q62 66 54 96Z" fill="${col}" ${sw()}/>`,
    hairWild: (c, col) => `<path d="M50 100 L43 70 L56 74 L51 45 L68 56 L71 33 L86 48 L96 29 L106 46 L120 31 L124 52 L141 41 L138 62 L155 64 L146 100 L138 72 L126 81 L118 66 L108 79 L98 64 L88 79 L78 66 L70 81 L60 72Z" fill="${col}" ${sw()}/>`,
    hairSlick: (c, col) => `<path d="M54 92 Q50 35 104 35 Q151 37 146 92 Q144 60 121 54 Q93 49 74 62 Q60 72 54 92Z" fill="${col}" ${sw()}/><path d="M88 40 Q100 50 128 50" fill="none" stroke="#fff" stroke-width="2" opacity=".35"/>`,
    greyTemples: () => mir(`<path d="M55 92 Q55 76 62 70 L66 90Z" fill="#e5e7eb" stroke="${O}" stroke-width="1"/>`),
    hairBob: (c, col) => ({
      b: `<path d="M45 96 Q41 29 100 29 Q159 29 155 96 L155 142 Q140 148 130 137 L70 137 Q60 148 45 142Z" fill="${col}" ${sw()}/>`,
      f: `<path d="M54 96 Q48 35 100 33 Q152 35 146 96 Q138 64 124 58 Q104 72 80 66 Q62 76 54 96Z" fill="${col}" ${sw()}/>`
    }),
    hairPony: (c, col) => ({
      b: `<path d="M134 56 Q182 64 170 136 Q160 104 138 92Z" fill="${col}" ${sw()}/>`,
      f: F.hairShort(c, col)
    }),
    hairAfro: (c, col) => ({
      b: `<circle cx="100" cy="68" r="60" fill="${col}" ${sw()}/>`,
      f: `<path d="M56 88 Q56 50 100 48 Q144 50 144 88 Q130 66 100 66 Q70 66 56 88Z" fill="${col}" ${sw(2)}/>`
    }),
    hairStreak: (c, col, st = "#fff") => {
      const h = F.hairLong(c, col);
      return { b: h.b, f: h.f + mir(`<path d="M74 58 Q60 72 56 100 Q64 80 84 62Z" fill="${st}" ${sw(1.5)}/>`) };
    },
    beard: (c, col) => `<path d="M55 102 Q57 152 100 162 Q143 152 145 102 Q139 128 121 134 Q100 124 79 134 Q61 128 55 102Z" fill="${col}" ${sw(2.5)}/>`,
    goatee: (c, col) => `<path d="M89 137 Q100 133 111 137 L106 154 Q100 158 94 154Z" fill="${col}" ${sw(2)}/>`,
    mustache: (c, col) => `<path d="M82 125 Q91 115 100 120 Q109 115 118 125 Q110 121 100 124 Q90 121 82 125Z" fill="${col}" ${sw(1.5)}/>`,
    stubble: c => clip(c, `<path d="M56 108 Q58 154 100 160 Q142 154 144 108 Q138 132 100 138 Q62 132 56 108Z" fill="#000" opacity=".16"/>`),
    /* ── masks, helmets, headgear ── */
    web: (c, col = O) => {
      const cx = 100, cy = 94, n = 14, rings = [14, 28, 44, 62, 82];
      let d = "";
      const pt = (i, r) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.2]; };
      for (let i = 0; i < n; i++) { const [x, y] = pt(i, 100); d += `M${cx} ${cy} L${x.toFixed(1)} ${y.toFixed(1)}`; }
      for (const r of rings) for (let i = 0; i < n; i++) {
        const [x0, y0] = pt(i, r), [x1, y1] = pt(i + 1, r), [mx, my] = pt(i + .5, r * .86);
        d += `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
      return clip(c, `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.6"/>`);
    },
    cowl: (c, col) => `<path d="M52 104 Q48 33 100 33 Q152 33 148 104 L140 114 Q126 120 114 112 Q100 120 86 112 Q74 120 60 114Z" fill="${col}" ${sw()}/>`,
    hood: (c, col) => ({
      b: `<path d="M33 172 Q23 35 100 21 Q177 35 167 172Z" fill="${col}" ${sw()}/><path d="M50 160 Q46 60 100 44 Q154 60 150 160Z" fill="#000" opacity=".28"/>`,
      f: `<path d="M48 126 Q39 29 100 25 Q161 29 152 126 L144 124 Q148 48 100 44 Q52 48 56 124Z" fill="${col}" ${sw()}/>`
    }),
    ironHelm: (c, col) => `<path d="M66 70 Q100 59 134 70 L136 108 Q128 141 100 149 Q72 141 64 108Z" fill="${col}" ${sw()}/><path d="M84 129 L116 129" stroke="${O}" stroke-width="2.5"/><path d="M100 61 L100 78" stroke="${O}" stroke-width="2"/><path d="M70 74 Q100 66 130 74" fill="none" stroke="#fff" stroke-width="2" opacity=".4"/>`,
    wingsHelm: (c, col) => `<path d="M56 78 Q56 35 100 33 Q144 35 144 78 Q122 66 100 66 Q78 66 56 78Z" fill="${col}" ${sw()}/>` +
      mir(`<path d="M58 66 Q36 52 22 24 Q30 44 25 52 Q36 52 40 61 Q33 64 29 73 Q44 70 58 77Z" fill="${col}" ${sw(2.5)}/>`),
    smallWings: (c, col = "#fff") => mir(`<path d="M59 76 Q46 70 41 57 Q50 66 52 61 Q54 70 61 69Z" fill="${col}" ${sw(2)}/>`),
    glyph: (c, t, col) => `<text x="100" y="74" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="24" fill="${col}" stroke="${O}" stroke-width="1">${t}</text>`,
    horns: (c, col) => `<path d="M56 78 Q56 43 100 41 Q144 43 144 78 Q122 68 100 70 Q78 68 56 78Z" fill="${col}" ${sw()}/>` +
      mir(`<path d="M80 50 Q60 34 55 5 Q50 -5 61 1 Q71 26 93 43Z" fill="${col}" ${sw(2.5)}/><path d="M56 78 L58 120 L66 118 L64 80Z" fill="${col}" ${sw(2)}/>`),
    devilHorns: (c, col) => mir(`<path d="M72 51 L63 25 L85 44Z" fill="${col}" ${sw(2.5)}/>`),
    antlers: (c, col) => {
      let s = "";
      for (let i = -3; i <= 3; i++) {
        const bx = 100 + i * 12, by = 47 + Math.abs(i) * 3, tx = 100 + i * 31, ty = -6 + Math.abs(i) * 14;
        s += `<path d="M${bx - 7} ${by} L${tx} ${ty} L${bx + 7} ${by}Z" fill="${col}" ${sw(2)}/>`;
      }
      return s + `<path d="M58 70 Q100 40 142 70 L138 78 Q100 54 62 78Z" fill="${col}" ${sw(2)}/>`;
    },
    crownSpikes: (c, col) => `<path d="M62 70 L66 50 L76 62 L86 40 L94 60 L100 34 L106 60 L114 40 L124 62 L134 50 L138 70 Q100 58 62 70Z" fill="${col}" ${sw(2)}/>`,
    tiara: (c, col, plain) => `<path d="M63 66 Q100 52 137 66 L133 74 Q100 62 67 74Z" fill="${col}" ${sw(2)}/>` + (plain ? "" : `<path d="M85 62 L91 38 L100 53 L109 38 L115 62Z" fill="${col}" ${sw(2)}/>`),
    crest: (c, col) => `<path d="M92 40 Q100 3 108 40 L104 70 L96 70Z" fill="${col}" ${sw(2)}/>`,
    magnetoHelm: (c, col) => `<path d="M50 104 Q44 27 100 27 Q156 27 150 104 L148 146 L134 146 L132 92 Q128 74 108 72 L100 87 L92 72 Q72 74 68 92 L66 146 L52 146Z" fill="${col}" ${sw()}/><path d="M60 60 Q100 36 140 60" fill="none" stroke="#fff" stroke-width="2.5" opacity=".35"/>`,
    doomMask: () => `<path d="M60 63 L140 63 L138 129 Q100 153 62 129Z" fill="#9ca3af" ${sw()}/>` +
      mir(`<path d="M69 89 L92 92 L92 98 L71 96Z" fill="#0a0a0a"/><circle cx="67" cy="114" r="2.2" fill="#4b5563"/><circle cx="67" cy="74" r="2.2" fill="#4b5563"/>`) +
      `<path d="M100 92 L100 117" stroke="#4b5563" stroke-width="3"/><rect x="87" y="123" width="26" height="4" fill="#0a0a0a"/><path d="M66 70 L132 70" stroke="#fff" opacity=".35" stroke-width="2"/>`,
    thanosChin: () => `<path d="M86 138 L88 152 M94 140 L95 156 M100 141 L100 158 M106 140 L105 156 M114 138 L112 152" stroke="${O}" stroke-width="2.5" stroke-linecap="round"/>`,
    thanosHelm: (c, col) => `<path d="M54 84 Q52 29 100 29 Q148 29 146 84 L153 111 L140 106 L138 76 Q120 62 100 62 Q80 62 62 76 L60 106 L47 111Z" fill="${col}" ${sw()}/><path d="M100 31 L100 60" stroke="${O}" stroke-width="2"/>`,
    galactusHelm: (c, col) => ({
      b: mir(`<path d="M58 62 L14 34 L22 72 L56 88Z" fill="${col}" ${sw(2.5)}/>`),
      f: `<path d="M51 102 Q45 40 70 26 L84 4 L100 24 L116 4 L130 26 Q155 40 149 102 L140 102 Q138 60 100 58 Q62 60 60 102Z" fill="${col}" ${sw()}/>` +
         mir(`<path d="M52 102 L60 102 L67 142 L56 139Z" fill="${col}" ${sw(2)}/>`) + `<path d="M100 26 L100 56" stroke="#fff" opacity=".3" stroke-width="3"/>`
    }),
    fins: (c, col) => mir(`<path d="M64 74 L43 20 L83 60Z" fill="${col}" ${sw(2.5)}/>`),
    catEars: (c, col) => mir(`<path d="M59 64 L61 28 L83 48Z" fill="${col}" ${sw(2.5)}/>`) + mir(`<path d="M60 84 Q80 80 94 86" fill="none" stroke="#c4b5fd" stroke-width="1.5" opacity=".7"/>`),
    antennae: (c, col) => mir(`<path d="M84 46 Q76 20 61 9" fill="none" stroke="${col}" stroke-width="3"/><circle cx="61" cy="9" r="4" fill="${col}" ${sw(1.5)}/>`),
    antHelm: (c, col) => `<path d="M50 100 Q44 31 100 29 Q156 31 150 100 L150 128 Q140 153 100 157 Q60 153 50 128Z" fill="${col}" ${sw()}/>` +
      mir(`<circle cx="80" cy="92" r="14" fill="#93c5fd" ${sw(4)}/><circle cx="75" cy="87" r="4" fill="#fff" opacity=".8"/>`) +
      `<rect x="80" y="118" width="40" height="22" rx="9" fill="#374151" ${sw(2.5)}/><path d="M86 124 L114 124 M86 129 L114 129 M86 134 L114 134" stroke="#9ca3af" stroke-width="1.5"/><path d="M58 60 Q100 40 142 60" fill="none" stroke="#fff" stroke-width="2.5" opacity=".3"/>`,
    wingsBack: (c, col) => ({
      b: mir(`<path d="M58 168 Q2 130 6 52 Q36 110 74 150Z" fill="${col}" ${sw(2.5)} opacity=".92"/><path d="M58 160 Q24 130 18 82 M62 156 Q38 128 34 100" fill="none" stroke="${O}" stroke-width="1.5" opacity=".5"/>`)
    }),
    rocket: () => mir(`<path d="M60 62 L52 20 L86 46Z" fill="#6b4f36" ${sw(2.5)}/><path d="M63 55 L58 31 L77 46Z" fill="#e9d5b5"/>`) +
      `<path d="M53 84 Q100 69 147 84 L143 105 Q120 111 100 101 Q80 111 57 105Z" fill="#2a1d14"/>` +
      mir(`<ellipse cx="80" cy="92" rx="7" ry="6" fill="#fff" ${sw(1.5)}/><circle cx="81" cy="92" r="3.4" fill="#111"/>`) +
      `<ellipse cx="100" cy="124" rx="27" ry="21" fill="#f1e4cc" ${sw(2.5)}/><ellipse cx="100" cy="111" rx="7" ry="5" fill="#111"/><path d="M90 130 Q100 138 110 130" fill="none" stroke="${O}" stroke-width="2.5"/>` +
      mir(`<path d="M74 120 L52 116 M74 126 L52 128" stroke="${O}" stroke-width="1.5"/>`),
    bark: c => {
      const r = rng("groot"); let d = "";
      for (let x = 54; x < 150; x += 9) { let y = 40, s = `M${x} ${y}`; while (y < 160) { y += 12; s += ` L${(x + (r() - .5) * 6).toFixed(1)} ${y}`; } d += s; }
      return clip(c, `<path d="${d}" fill="none" stroke="#4a2f17" stroke-width="2" opacity=".7"/><ellipse cx="72" cy="118" rx="6" ry="4" fill="#4a2f17" opacity=".6"/>`) +
        `<g fill="#4ade80" ${sw(1.5)}><ellipse cx="78" cy="42" rx="9" ry="5" transform="rotate(-30 78 42)"/><ellipse cx="100" cy="34" rx="9" ry="5"/><ellipse cx="124" cy="44" rx="9" ry="5" transform="rotate(30 124 44)"/><ellipse cx="62" cy="54" rx="7" ry="4" transform="rotate(-50 62 54)"/></g>`;
    },
    drax: (c, col) => clip(c, `<path d="M58 70 Q80 58 100 70 Q120 58 142 70 M62 104 Q74 122 66 142 M138 104 Q126 122 134 142 M100 40 L100 64 M84 150 Q100 140 116 150" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>`),
    gamora: () => mir(`<path d="M66 100 Q71 113 64 125 M71 99 Q77 109 73 119" stroke="#111" stroke-width="2.5" fill="none"/><circle cx="70" cy="84" r="1.6" fill="#e5e7eb"/><circle cx="66" cy="88" r="1.6" fill="#e5e7eb"/>`),
    nebula: c => clip(c, `<path d="M40 30 L120 30 Q114 56 96 66 Q76 74 70 98 Q62 120 40 128Z" fill="#1e293b"/><path d="M96 66 Q76 74 70 98 Q62 120 40 128" fill="none" stroke="#94a3b8" stroke-width="2"/><path d="M60 50 L90 46 M54 70 L78 64" stroke="#ef4444" stroke-width="2"/><circle cx="66" cy="94" r="5" fill="#ef4444" ${glow(c)}/>`),
    rocks: (c, col) => {
      const r = rng("thing"); let d = "";
      for (let row = 0, y = 34; y < 164; y += 17, row++) for (let x = 44 + (row % 2) * 10; x < 160; x += 21) {
        const j = () => (r() - .5) * 6;
        d += `M${x + j()} ${y + j()} L${x + 18 + j()} ${y + 2 + j()} L${x + 17 + j()} ${y + 15 + j()} L${x + 1 + j()} ${y + 14 + j()}Z`;
      }
      return clip(c, `<path d="${d}" fill="#000" fill-opacity=".06" stroke="${col}" stroke-width="2.2"/>`);
    },
    skull: (c, col) => `<path d="M60 88 Q58 40 100 40 Q142 40 140 88 Q140 114 126 122 L122 146 Q100 154 78 146 L74 122 Q60 114 60 88Z" fill="${col}" ${sw()}/><path d="M66 112 Q72 124 80 122 M134 112 Q128 124 120 122" fill="none" stroke="${O}" stroke-width="2" opacity=".6"/>`,
    flames: (c, c1 = "#f97316", c2 = "#fde047") => ({
      b: `<g class="flick"><path d="M46 122 Q20 84 38 44 Q47 74 60 70 Q53 33 78 6 Q78 40 90 46 Q92 16 100 -4 Q108 16 110 46 Q122 40 122 6 Q147 33 140 70 Q153 74 162 44 Q180 84 154 122Z" fill="${c1}" ${sw(2.5)}/>` +
         `<path d="M46 122 Q20 84 38 44 Q47 74 60 70 Q53 33 78 6 Q78 40 90 46 Q92 16 100 -4 Q108 16 110 46 Q122 40 122 6 Q147 33 140 70 Q153 74 162 44 Q180 84 154 122Z" fill="${c2}" opacity=".85" transform="translate(100 126) scale(.72) translate(-100 -126)"/></g>`
    }),
    gem: (c, col) => `<path d="M100 55 L108 66 L100 77 L92 66Z" fill="${col}" ${sw(2)} ${glow(c)}/>`,
    novaHelm: (c, col) => `<path d="M51 104 Q45 31 100 29 Q155 31 149 104 L140 104 Q138 70 100 70 Q62 70 60 104Z" fill="${col}" ${sw()}/>` +
      `<path d="M96 31 L100 2 L104 31Z" fill="${col}" ${sw(2)}/>` + mir(`<path d="M62 52 L38 28 L68 44Z" fill="${col}" ${sw(2)}/><path d="M52 104 L60 104 L70 141 L58 137Z" fill="${col}" ${sw(2)}/>`) +
      `<path d="M66 70 Q100 60 134 70" fill="none" stroke="#dc2626" stroke-width="4"/>`,
    kangHelm: (c, col) => ({
      b: `<path d="M34 172 L38 70 Q46 58 57 72 L58 150 L142 150 L143 72 Q154 58 162 70 L166 172Z" fill="${col}" ${sw()}/>`,
      f: mir(`<path d="M51 72 L64 66 L68 131 L53 135Z" fill="${col}" ${sw(2.5)}/>`) + `<path d="M58 72 Q60 37 100 35 Q140 37 142 72 Q120 58 100 58 Q80 58 58 72Z" fill="${col}" ${sw()}/>`
    }),
    bowl: c => `<g ${glow(c)}><ellipse cx="88" cy="92" rx="30" ry="24" fill="#86efac" opacity=".7"/><ellipse cx="114" cy="104" rx="26" ry="22" fill="#4ade80" opacity=".6"/><ellipse cx="100" cy="76" rx="22" ry="16" fill="#bbf7d0" opacity=".7"/></g>` +
      `<path d="M74 96 Q86 88 94 96 M106 96 Q114 88 126 96" fill="none" stroke="#14532d" stroke-width="3" opacity=".6"/>` +
      `<circle cx="100" cy="92" r="64" fill="#dcfce7" fill-opacity=".12" stroke="#e5e7eb" stroke-width="4"/><path d="M58 70 Q66 44 92 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>` +
      `<rect x="60" y="150" width="80" height="12" rx="4" fill="#9ca3af" ${sw(2.5)}/>`,
    electroMask: (c, col) => {
      let pts = []; const n = 10;
      for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 50 : 84; pts.push(`${(100 + Math.cos(a) * r).toFixed(1)},${(96 + Math.sin(a) * r * 1.05).toFixed(1)}`); }
      return { b: `<polygon points="${pts.join(" ")}" fill="${col}" ${sw()}/>` };
    },
    goblin: (c, col) => ({
      b: mir(`<path d="M58 88 L18 58 L56 112Z" fill="${c.skin}" ${sw(2.5)}/>`),
      f: `<path d="M49 76 Q49 28 100 26 Q152 26 158 58 Q180 78 170 104 Q158 78 147 75 Q120 57 100 59 Q72 59 49 76Z" fill="${col}" ${sw()}/>`
    }),
    tentacles: (c, col) => {
      const arm = d => `<path d="${d}" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#4b5563" stroke-width="8" stroke-dasharray="3 7"/>`;
      const claw = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0 L-8 -14 M0 0 L0 -16 M0 0 L8 -14" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M0 0 L-8 -14 M0 0 L0 -16 M0 0 L8 -14" stroke="#e5e7eb" stroke-width="2.5" stroke-linecap="round"/></g>`;
      return { b: arm("M70 168 Q20 150 18 80") + arm("M76 166 Q50 100 34 26") + arm("M130 168 Q180 150 182 80") + arm("M124 166 Q150 100 166 26") + claw(18, 80, -10) + claw(34, 26, -20) + claw(182, 80, 10) + claw(166, 26, 20) };
    },
    vulture: () => ({ b: mir(`<path d="M60 160 L8 120 L30 146 L0 150 L32 160 L8 176 L52 170Z" fill="#15803d" ${sw(2)}/>`) + `<path d="M58 148 Q100 172 142 148 L148 170 Q100 188 52 170Z" fill="#e5e7eb" ${sw(2.5)}/>` }),
    mane: (c, col) => ({ b: `<path d="M28 196 L34 148 L46 160 L48 132 L62 148 L66 124 L80 144 L100 128 L120 144 L134 124 L138 148 L152 132 L154 160 L166 148 L172 196Z" fill="${col}" ${sw(2.5)}/>` }),
    target: () => `<circle cx="100" cy="66" r="10" fill="#fff" ${sw(2)}/><circle cx="100" cy="66" r="6" fill="#111"/><circle cx="100" cy="66" r="2.6" fill="#fff"/>`,
    apocHelm: (c, col) => ({
      b: mir(`<path d="M56 70 Q28 70 28 112 L28 170" fill="none" stroke="${O}" stroke-width="14"/><path d="M56 70 Q28 70 28 112 L28 170" fill="none" stroke="${col}" stroke-width="9"/>`),
      f: `<path d="M54 84 Q52 33 100 31 Q148 33 146 84 Q124 72 100 72 Q76 72 54 84Z" fill="${col}" ${sw()}/>` + mir(`<path d="M66 102 L73 132" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round"/>`) + `<path d="M88 130 Q100 126 112 130" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" fill="none"/>`
    }),
    juggHelm: (c, col) => `<path d="M45 104 Q39 25 100 23 Q161 25 155 104 L155 152 L131 152 L131 82 L69 82 L69 152 L45 152Z" fill="${col}" ${sw()}/><path d="M50 60 Q100 45 150 60" stroke="#7f1d1d" stroke-width="6" fill="none"/>` + mir(`<circle cx="57" cy="118" r="3" fill="#7f1d1d"/><circle cx="57" cy="134" r="3" fill="#7f1d1d"/>`),
    scales: (c, col) => { let d = ""; for (let y = 40, r = 0; y < 160; y += 9, r++) for (let x = 50 + (r % 2) * 5; x < 152; x += 10) d += `M${x - 4} ${y} Q${x} ${y + 6} ${x + 4} ${y}`; return clip(c, `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.3" opacity=".7"/>`); },
    diamond: (c, col) => `<path d="M100 52 L108 65 L100 78 L92 65Z" fill="${col}" ${sw(2)}/>`,
    fur: (c, col) => {
      let pts = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = i % 2 ? 54 : 64; pts.push(`${(100 + Math.cos(a) * r).toFixed(1)},${(96 + Math.sin(a) * r * 1.12).toFixed(1)}`); }
      return { b: `<polygon points="${pts.join(" ")}" fill="${col}" ${sw(2.5)}/>` + mir(`<path d="M60 70 L50 40 L76 56Z" fill="${col}" ${sw(2.5)}/>`), f: mir(`<path d="M56 112 L64 118 L58 124 L68 128" fill="none" stroke="${O}" stroke-width="2"/>`) };
    },
    ice: c => clip(c, `<path d="M40 60 L80 80 L70 130 L40 120 M80 80 L120 70 L150 90 M120 70 L130 40 M70 130 L110 150 L130 120 L150 90 M110 150 L100 170 M80 80 L100 110 L130 120" fill="none" stroke="#fff" stroke-width="2" opacity=".75"/><path d="M60 50 L96 44 L74 72Z" fill="#fff" opacity=".35"/>`),
    steel: c => clip(c, `<path d="M40 70 L160 70 M40 112 L160 112 M100 40 L100 70 M76 112 L76 160 M124 112 L124 160" stroke="#4b5563" stroke-width="2.5"/><path d="M62 50 Q80 44 96 50" stroke="#fff" stroke-width="4" opacity=".55" fill="none"/>`),
    pointEars: (c, col) => ({ b: mir(`<path d="M58 90 L32 68 L56 114Z" fill="${col}" ${sw(2.5)}/>`) }),
    tail: (c, col) => ({ b: `<path d="M150 200 Q194 150 172 108 Q162 90 178 78" fill="none" stroke="${O}" stroke-width="9"/><path d="M150 200 Q194 150 172 108 Q162 90 178 78" fill="none" stroke="${col}" stroke-width="5"/><path d="M178 78 L166 66 L192 66Z" fill="${col}" ${sw(2)}/>` }),
    squirrel: () => ({
      b: `<path d="M150 200 Q202 168 192 108 Q188 58 148 70 Q176 90 166 130 Q160 170 138 192Z" fill="#92400e" ${sw(2.5)}/><path d="M160 180 Q190 150 182 110" fill="none" stroke="#fbbf24" stroke-width="3" opacity=".6"/>`,
      f: mir(`<path d="M64 58 L56 28 L82 48Z" fill="#92400e" ${sw(2.5)}/><path d="M66 52 L62 36 L76 48Z" fill="#fca5a5"/>`)
    }),
    bolt: (c, col) => `<path d="M100 70 L100 48 M100 48 L91 30 M100 48 L109 30" stroke="${O}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M100 70 L100 48 M100 48 L91 30 M100 48 L109 30" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round" ${glow(c)}/>` +
      mir(`<path d="M58 82 Q78 70 97 77" stroke="${col}" stroke-width="3" fill="none"/><path d="M60 108 Q76 112 84 124" stroke="${col}" stroke-width="3" fill="none"/>`),
    tendrils: (c, col) => {
      let s = ""; const r = rng("tendril" + col);
      for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI, x0 = 100 + Math.cos(a) * 40, y0 = 70 + Math.sin(a) * 40, x1 = 100 + Math.cos(a) * 95, y1 = 70 + Math.sin(a) * 85, mx = (x0 + x1) / 2 + (r() - .5) * 40, my = (y0 + y1) / 2 + (r() - .5) * 40;
        s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${(7 - r() * 3).toFixed(1)}" stroke-linecap="round"/>`; }
      return { b: `<g stroke-opacity=".95">${s}</g>` };
    },
    knull: () => ({ b: `<path d="M45 80 Q39 19 100 21 Q161 19 155 80 L172 202 L28 202Z" fill="#e5e7eb" ${sw()}/>`, f: `<path d="M54 100 Q46 35 100 33 Q154 35 146 100 Q138 64 100 58 Q62 64 54 100Z" fill="#e5e7eb" ${sw()}/>` }),
    planetFace: c => clip(c, `<path d="M20 70 Q100 50 180 74 M20 130 Q100 112 180 136 M24 160 Q100 146 176 166" fill="none" stroke="#78350f" stroke-width="6" opacity=".55"/><path d="M40 40 Q60 30 80 44 Q70 60 46 56Z M130 150 Q150 140 168 156 Q150 170 132 164Z" fill="#15803d" opacity=".8"/><circle cx="150" cy="56" r="8" fill="#000" opacity=".2"/><circle cx="46" cy="140" r="6" fill="#000" opacity=".2"/>`) +
      mir(`<path d="M58 92 Q74 80 92 92 Q74 100 58 92Z" fill="#7dd3fc" ${sw(2)} ${glow(c)}/><path d="M56 80 L92 84" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`) +
      `<path d="M70 128 Q100 144 130 128 Q100 136 70 128Z" fill="#3b0a0a" ${sw(2.5)}/><path d="M100 98 L94 118 L104 118" fill="none" stroke="${O}" stroke-width="2.5"/>` +
      `<circle cx="100" cy="100" r="80" fill="none" stroke="#7dd3fc" stroke-width="3" opacity=".5"/>`,
    insect: c => mir(`<path d="M78 48 Q62 22 40 14" fill="none" stroke="${O}" stroke-width="3"/><path d="M60 60 Q74 50 92 54 L90 70 Q74 66 62 72Z" fill="#14532d" ${sw(2)}/>`) +
      `<path d="M100 40 L100 70 M76 108 L124 108" stroke="#14532d" stroke-width="3"/><path d="M84 124 L92 140 L100 128 L108 140 L116 124" fill="none" stroke="${O}" stroke-width="3"/>` +
      mir(`<path d="M54 76 Q44 96 56 118" fill="none" stroke="#facc15" stroke-width="3"/>`),
    abom: c => mir(`<path d="M56 90 L36 76 L42 92 L30 96 L56 108Z" fill="${c.skin}" ${sw(2.5)}/>`) +
      `<path d="M64 70 Q72 62 80 70 Q88 62 100 70 Q112 62 120 70 Q128 62 136 70" fill="none" stroke="${O}" stroke-width="3"/>` + F.scales(c, "#365314"),
    lizard: c => `<path d="M70 108 Q100 92 130 108 Q138 138 100 150 Q62 138 70 108Z" fill="${c.skin}" ${sw(2.5)}/><circle cx="92" cy="112" r="2.5" fill="${O}"/><circle cx="108" cy="112" r="2.5" fill="${O}"/>` +
      `<path d="M74 132 Q100 146 126 132" fill="none" stroke="${O}" stroke-width="3"/><path d="M80 134 L84 140 L88 136 L92 142 L96 137 L100 143 L104 137 L108 142 L112 136 L116 140 L120 134" fill="#fff" stroke="${O}" stroke-width="1"/>`,
    rhino: (c, col) => `<path d="M47 112 Q41 29 100 27 Q159 29 153 112 L147 120 L140 82 Q120 70 100 70 Q80 70 60 82 L53 120Z" fill="${col}" ${sw()}/>` +
      `<path d="M88 80 Q94 28 114 14 Q108 44 112 80Z" fill="#e5e7eb" ${sw(2.5)}/>` + mir(`<path d="M60 44 L54 26 L72 38Z" fill="#e5e7eb" ${sw(2)}/>`),
    scar: (c, col) => `<path d="M114 78 L125 112 M117 84 L111 88 M121 95 L114 99 M124 104 L117 108" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`,
    headband: (c, col) => `<path d="M53 74 Q100 61 147 74 L147 83 Q100 70 53 83Z" fill="${col}" ${sw(2)}/>`,
    ninjaMask: (c, col) => `<path d="M57 106 Q100 99 143 106 L141 128 Q132 152 100 159 Q68 152 59 128Z" fill="${col}" ${sw(2.5)}/>`,
    speckle: (c, col) => { const r = rng("sand"); let s = ""; for (let i = 0; i < 90; i++) s += `<circle cx="${(50 + r() * 100).toFixed(1)}" cy="${(40 + r() * 120).toFixed(1)}" r="${(0.8 + r() * 1.6).toFixed(1)}"/>`; return clip(c, `<g fill="${col}" opacity=".6">${s}</g>`); },
    modokBand: (c, col) => `<path d="M33 84 Q100 66 167 84 L167 98 Q100 80 33 98Z" fill="${col}" ${sw(2.5)}/>` + mir(`<rect x="26" y="96" width="14" height="30" rx="4" fill="${col}" ${sw(2)}/>`),
    ultron: c => `<path d="M62 76 L138 76 M70 112 L130 112 M100 44 L100 76" stroke="#6b7280" stroke-width="2.5"/>` + mir(`<path d="M58 60 L40 38 L64 50Z" fill="#9ca3af" ${sw(2)}/>`) +
      `<path d="M82 124 Q100 138 118 124 L113 134 Q100 142 87 134Z" fill="#ef4444" ${sw(1.5)} ${glow(c)}/>`,
    collar: (c, col) => ({ b: `<path d="M38 172 Q28 108 51 66 Q60 110 70 140 L130 140 Q140 110 149 66 Q172 108 162 172Z" fill="${col}" ${sw()}/>` }),
    cape: (c, col) => ({ b: `<path d="M3 204 Q11 145 60 137 L140 137 Q189 145 197 204Z" fill="${col}" ${sw()}/>` }),
    /* chest emblem */
    emblem: (c, type, col = "#fff") => {
      const cx = 100, cy = 183;
      const star = (r) => { let p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); } return `<polygon points="${p}" fill="${col}" ${sw(1.5)}/>`; };
      switch (type) {
        case "star": return star(14);
        case "spider": return `<g stroke="${col}" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M100 178 L84 168 L78 156 M100 178 L82 176 L74 170 M100 186 L84 190 L78 200 M100 186 L82 196 L76 204 M100 178 L116 168 L122 156 M100 178 L118 176 L126 170 M100 186 L116 190 L122 200 M100 186 L118 196 L124 204"/></g><ellipse cx="100" cy="176" rx="4" ry="5" fill="${col}"/><ellipse cx="100" cy="188" rx="5" ry="8" fill="${col}"/>`;
        case "reactor": return `<circle cx="${cx}" cy="${cy}" r="12" fill="#0f172a" ${sw(2)}/><circle cx="${cx}" cy="${cy}" r="8" fill="${col}" ${glow(c)}/><circle cx="${cx}" cy="${cy}" r="4" fill="#fff"/>`;
        case "x": return `<circle cx="${cx}" cy="${cy}" r="12" fill="#111" ${sw(1.5)}/><path d="M92 175 L108 191 M108 175 L92 191" stroke="${col}" stroke-width="4.5"/>`;
        case "four": return `<circle cx="${cx}" cy="${cy}" r="12" fill="${col}" ${sw(1.5)}/><text x="100" y="190" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="20" fill="#1e40af">4</text>`;
        case "skull": return `<path d="M82 168 Q82 158 100 158 Q118 158 118 168 Q118 180 112 184 L112 204 L88 204 L88 184 Q82 180 82 168Z" fill="${col}"/><ellipse cx="93" cy="171" rx="5" ry="6" fill="#111"/><ellipse cx="107" cy="171" rx="5" ry="6" fill="#111"/><path d="M94 188 L94 204 M100 188 L100 204 M106 188 L106 204" stroke="#111" stroke-width="2"/>`;
        case "moon": return `<path d="M108 168 A16 16 0 1 0 108 198 A12 12 0 1 1 108 168Z" fill="${col}" ${sw(1.5)}/>`;
        case "bolt": return `<path d="M104 166 L90 186 L100 186 L94 202 L112 180 L102 180 L108 166Z" fill="${col}" ${sw(1.5)}/>`;
        case "eye": return `<circle cx="${cx}" cy="${cy - 18}" r="11" fill="${col}" ${sw(2)}/><path d="M92 165 Q100 158 108 165 Q100 172 92 165Z" fill="#fff"/><circle cx="100" cy="165" r="3" fill="#16a34a" ${glow(c)}/>`;
        case "ring": return `<circle cx="${cx}" cy="${cy}" r="10" fill="none" stroke="${col}" stroke-width="4" ${glow(c)}/>`;
        case "hourglass": return `<path d="M90 172 L110 172 L100 182 Z M90 194 L110 194 L100 184Z" fill="${col}"/>`;
        case "fangs": { let s = ""; for (let i = -4; i <= 4; i++) { const x = 100 + i * 9, y = 164 + i * i * 0.9; s += `<path d="M${x - 3} ${y} L${x} ${y + 9} L${x + 3} ${y}Z" fill="${col}"/>`; } return `<path d="M62 160 Q100 190 138 160" fill="none" stroke="${col}" stroke-width="2"/>` + s; }
        case "chain": return `<g fill="none" stroke="${col}" stroke-width="3.5"><ellipse cx="78" cy="192" rx="7" ry="4.5"/><ellipse cx="91" cy="194" rx="7" ry="4.5"/><ellipse cx="104" cy="195" rx="7" ry="4.5"/><ellipse cx="117" cy="194" rx="7" ry="4.5"/></g>`;
        case "dragon": return `<path d="M84 196 Q80 176 96 172 Q110 170 108 182 Q106 190 96 186 Q104 182 100 178 Q90 178 92 190 Q96 200 112 196 Q124 190 118 170" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>`;
        case "ascot": return `<path d="M88 156 L112 156 L104 176 L100 196 L96 176Z" fill="${col}" ${sw(1.5)}/>`;
        case "stripes": return `<g fill="${col}"><rect x="34" y="174" width="132" height="6"/><rect x="28" y="186" width="144" height="6"/><rect x="24" y="198" width="152" height="6"/></g>`;
        case "discs": return mir(`<circle cx="84" cy="174" r="7" fill="${col}" ${sw(1.5)}/><circle cx="84" cy="192" r="7" fill="${col}" ${sw(1.5)}/>`);
        case "bird": return `<path d="M100 196 L94 182 Q80 174 70 160 Q86 166 96 176 L100 166 L104 176 Q114 166 130 160 Q120 174 106 182Z" fill="${col}" ${sw(1.5)}/>`;
        case "dd": return `<text x="100" y="192" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="24" fill="${col}" letter-spacing="-3">DD</text>`;
        case "dp": return `<circle cx="${cx}" cy="${cy}" r="13" fill="${col}" ${sw(1.5)}/><rect x="97" y="170" width="6" height="26" fill="#b91c1c"/><circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="#b91c1c" stroke-width="2"/>`;
        default: return "";
      }
    }
  };

  function portrait(ch, opts = {}) {
    const id = "hp" + (++UID);
    const [p, s, a] = ch.c;
    const skin = ch.skin || p, body = ch.b || p, hs = ch.hs || "round";
    const c = { id, p, s, a, skin, body, ch };
    let back = "", front = "";
    for (const spec of ch.f || []) {
      const [n, ...args] = spec.split(":");
      const fn = F[n]; if (!fn) continue;
      const r = fn(c, ...args);
      if (typeof r === "string") front += r; else { back += r.b || ""; front += r.f || ""; }
    }
    const head = HEADS[hs] || HEADS.round;
    let rays = "";
    for (let i = 0; i < 16; i++) { const a0 = (i / 16) * Math.PI * 2, a1 = a0 + Math.PI / 32; rays += `M100 100 L${(100 + Math.cos(a0) * 160).toFixed(1)} ${(100 + Math.sin(a0) * 160).toFixed(1)} L${(100 + Math.cos(a1) * 160).toFixed(1)} ${(100 + Math.sin(a1) * 160).toFixed(1)}Z`; }
    const noBody = hs === "planet";
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ch.n}" class="hp">
<defs>
 <radialGradient id="${id}-bg" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${p}"/><stop offset="1" stop-color="#07070d"/></radialGradient>
 <pattern id="${id}-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.4" fill="#000"/></pattern>
 <clipPath id="${id}-hc">${head || "<rect width='0' height='0'/>"}</clipPath>
 <filter id="${id}-gl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<rect width="200" height="200" fill="url(#${id}-bg)"/>
<g class="rays"><path d="${rays}" fill="#fff" opacity=".09"/></g>
<rect width="200" height="200" fill="url(#${id}-dots)" opacity=".28"/>
<g class="fig">
${back}
${noBody ? "" : `<path d="M17 206 C21 168 58 154 100 154 C142 154 179 168 183 206Z" fill="${body}" ${sw()}/><path d="M40 176 Q100 160 160 176" fill="none" stroke="#fff" stroke-width="3" opacity=".18"/>`}
${noBody || hs === "none" ? "" : `<path d="M86 130 L86 160 Q100 166 114 160 L114 130Z" fill="${skin}" ${sw()}/>`}
${hs === "none" ? "" : `<g fill="${skin}" ${sw()}>${head}</g><g clip-path="url(#${id}-hc)"><ellipse cx="142" cy="112" rx="30" ry="74" fill="#000" opacity=".2"/><ellipse cx="76" cy="66" rx="16" ry="10" fill="#fff" opacity=".2"/></g>`}
${front}
</g>
</svg>`;
  }

  window.HC_PORTRAIT = portrait;
})();

// xrboards.js — everything flat, for somebody inside the picture. There is no glass
// in front of a headset to write on, so the words hang in the air: what the page says
// is read off the page (the same elements hud.js and menu.js fill in) and painted here.
//
//   menu     title, pause, options, the end: a board in front of you, pressed by pointing
//   glass    the radio, a note, a button name: below where you look, coming after you slowly
//   wrist    what to do, what is listening, what is left: on the back of your left hand
//   shell    darkness from the edges in, for comfort, for pain, and for going black

import * as THREE from 'three';
import { clamp, damp, wrapAngle } from './util.js';

const $ = (id) => document.getElementById(id), CREAM = '#f4e6c8', AMBER = '#ffb13d', RED = '#ff6a3d', BIG = 'Bowlby, Impact, sans-serif', SMALL = 'Barlow, Arial, sans-serif';
const shown = (e) => e && !e.classList.contains('hide'), text = (e) => (e ? e.textContent.trim().replace(/\s+/g, ' ') : '');

export function createBoards({ G }) {
  const group = new THREE.Group(), v = new THREE.Vector3(), q = new THREE.Quaternion(), n = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  function board(w, h, px) {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = 60; m.frustumCulled = false; m.visible = false; group.add(m); return { m, c, g: c.getContext('2d'), t, w, h, was: null };
  }
  const menu = board(1.72, 1.29, 1376), glass = board(1.5, 0.75, 1200), wrist = board(0.125, 0.0875, 600);
  /** words over as many lines as they need. Returns where the next one would go */
  function write(g, s, x, y, max, size, font, color, align = 'left', draw = true) {
    g.font = `${font === BIG ? '' : '700 '}${size}px ${font}`; g.textAlign = align; g.textBaseline = 'alphabetic'; const out = []; let l = ''; for (const w of s.split(' ')) { const k = l ? `${l} ${w}` : w; if (l && g.measureText(k).width > max) { out.push(l); l = w; } else l = k; } if (l) out.push(l);
    for (const line of out) { y += size * 1.18; if (draw) { g.lineWidth = Math.max(3, size * 0.16); g.strokeStyle = 'rgba(20,8,2,.72)'; g.lineJoin = 'round'; g.strokeText(line, x, y); g.fillStyle = color; g.fillText(line, x, y); } } return y;
  }
  const sheet = (b, line = 'rgba(255,177,61,.55)') => { const { g, c } = b; g.clearRect(0, 0, c.width, c.height); g.fillStyle = 'rgba(17,9,5,.90)'; g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, 26); g.fill(); g.stroke(); };

  // ── the board you point at ──
  let items = [], at = -1, sig = '';
  function read() {
    const id = ['title', 'pause', 'options', 'end'].find((i) => shown($(i))); if (!id) return null; const o = $(id), P = { id, head: '', lines: [], rows: [], pairs: [] };
    if (id === 'title') { P.head = 'DUST WAKE'; P.lines.push(text($('tag'))); for (const b of $('chapters').children) P.rows.push({ top: text(b.querySelector('.no')), big: text(b.querySelector('b')), low: text(b.querySelector('small')), on: b.classList.contains('sel'), go: () => b._go(), card: true }); }
    else { P.head = text(o.querySelector('h2')); for (const e of o.querySelectorAll('small, p')) if (text(e) && e.id !== 'hint') P.lines.push(text(e)); }
    for (const r of o.querySelectorAll('.opt')) if (shown(r)) P.rows.push({ opt: true, big: text(r.querySelector('span')), low: text(r.querySelector('i')), go: (u) => r._step(u < 0.72 ? -1 : 1) });
    const dt = [...o.querySelectorAll('dt')], dd = [...o.querySelectorAll('dd')]; dt.forEach((e, i) => P.pairs.push([text(e), text(dd[i])]));
    for (const b of o.querySelectorAll('.row > button, .col > button, #gear > button')) if (shown(b) && !b.classList.contains('vr')) P.rows.push({ big: b.dataset.name || text(b), main: b.classList.contains('main'), go: () => b._go() });
    if (id !== 'options') P.rows.push({ big: 'LEAVE VR', go: () => G.xr && G.xr.leave() }); return P;
  }
  function paint(P) {
    const { g, c } = menu, W = c.width, H = c.height, L = 56; sheet(menu); let y = 34; y = write(g, P.head.toUpperCase(), L, y, W - L * 2, P.id === 'title' ? 84 : 62, BIG, AMBER); for (const s of P.lines.slice(0, 3)) y = write(g, s, L, y + 6, W - L * 2, 30, SMALL, CREAM); for (const [a, b] of P.pairs) { write(g, a, L, y, 500, 32, SMALL, 'rgba(244,230,200,.7)'); y = write(g, b, L + 420, y, 500, 32, SMALL, CREAM); }
    y += 30; items = []; const cards = P.rows.filter((r) => r.card), opts = P.rows.filter((r) => r.opt), rest = P.rows.filter((r) => !r.card && !r.opt), put = (r, x, yy, w, h) => { const hot = items.length === at; items.push({ r, x, y: yy, w, h }); g.fillStyle = hot ? 'rgba(255,177,61,.30)' : r.on || r.main ? 'rgba(255,177,61,.16)' : 'rgba(244,230,200,.07)'; g.strokeStyle = hot || r.on ? AMBER : 'rgba(244,230,200,.22)'; g.lineWidth = hot ? 5 : 2.5; g.beginPath(); g.roundRect(x, yy, w, h, 14); g.fill(); g.stroke(); return hot; };
    if (cards.length) { const cols = 4, w = (W - L * 2 - 20 * (cols - 1)) / cols, h = 236; cards.forEach((r, i) => { const x = L + (i % cols) * (w + 20), yy = y + Math.floor(i / cols) * (h + 20); put(r, x, yy, w, h); write(g, r.top, x + 20, yy + 14, w - 40, 26, SMALL, AMBER); write(g, r.big.toUpperCase(), x + 20, yy + 48, w - 36, 34, BIG, CREAM); write(g, r.low, x + 20, yy + h - 52, w - 40, 24, SMALL, 'rgba(244,230,200,.75)'); }); y += Math.ceil(cards.length / cols) * (h + 20) + 12; }
    if (opts.length) { const h = Math.min(72, (H - y - 130) / opts.length - 8); for (const r of opts) { put(r, L, y, W - L * 2, h); write(g, r.big, L + 24, y + h / 2 - 24, 700, 30, SMALL, CREAM); write(g, '‹', W - L - 420, y + h / 2 - 28, 60, 38, SMALL, AMBER, 'center'); write(g, r.low, W - L - 230, y + h / 2 - 24, 320, 30, SMALL, CREAM, 'center'); write(g, '›', W - L - 40, y + h / 2 - 28, 60, 38, SMALL, AMBER, 'center'); y += h + 8; } y += 8; }
    if (P.id === 'pause') { for (const r of rest) { put(r, L, y, W - L * 2, 84); write(g, r.big, W / 2, y + 12, W, 38, BIG, r.main ? AMBER : CREAM, 'center'); y += 98; } } else { const w = (W - L * 2 - 20 * (rest.length - 1)) / rest.length, yy = Math.min(H - 130, Math.max(y, H - 140)); rest.forEach((r, i) => { put(r, L + i * (w + 20), yy, w, 92); write(g, r.big, L + i * (w + 20) + w / 2, yy + 16, w, 38, BIG, r.main ? AMBER : CREAM, 'center'); }); }
    menu.t.needsUpdate = true;
  }

  // ── the words that follow you ──
  function glassText() {
    const L = []; const card = $('card'); if (shown(card)) L.push(['card', text(card.querySelector('small')), text(card.querySelector('h2')), text(card.querySelector('p'))]); if (shown($('dead'))) L.push(['card', '', text($('deadH')), text($('deadS'))]);
    if ($('hud').style.visibility !== 'hidden' && shown($('hud'))) { if ($('note').classList.contains('on')) L.push(['note', text($('note'))]); const p = $('prompt').innerText || text($('prompt')), key = $('prompt').querySelector('kbd'); if (p.trim()) L.push(['prompt', key ? text(key) : '', text($('prompt')).slice(key ? text(key).length : 0).trim()]); if ($('radio').classList.contains('on')) L.push(['radio', text($('radio').querySelector('b')), text($('radio').querySelector('span'))]); } return L;
  }
  function paintGlass(L) {
    const { g, c } = glass, W = c.width, H = c.height; g.clearRect(0, 0, W, H); for (const [k, a, b, d] of L) {
      if (k === 'card') { let y = 20; if (a) y = write(g, a, W / 2, y, W, 34, SMALL, AMBER, 'center'); y = write(g, b.toUpperCase(), W / 2, y, W - 40, 92, BIG, CREAM, 'center'); write(g, d, W / 2, y + 8, W - 160, 38, SMALL, CREAM, 'center'); }
      if (k === 'note') write(g, a, W / 2, 250, W - 80, 52, BIG, AMBER, 'center');
      if (k === 'prompt') { g.font = `700 36px ${SMALL}`; const kw = a ? g.measureText(a).width + 34 : 0, w = kw + g.measureText(b).width + (a ? 16 : 0), x = W / 2 - w / 2; if (a) { g.fillStyle = CREAM; g.beginPath(); g.roundRect(x, 352, kw, 52, 10); g.fill(); g.fillStyle = '#1b0d06'; g.textAlign = 'center'; g.fillText(a, x + kw / 2, 391); } write(g, b, x + kw + (a ? 16 : 0), 348, W, 36, SMALL, CREAM); }
      if (k === 'radio') { const n0 = write(g, b, W / 2, 0, W - 140, 46, SMALL, CREAM, 'center', false), h = n0 + 70; g.fillStyle = 'rgba(17,9,5,.72)'; g.beginPath(); g.roundRect(40, H - h - 8, W - 80, h, 18); g.fill(); write(g, a, W / 2, H - h - 2, W, 32, SMALL, a === 'YOU' ? CREAM : AMBER, 'center'); write(g, b, W / 2, H - h + 40, W - 140, 46, SMALL, CREAM, 'center'); }
    } glass.t.needsUpdate = true;
  }
  function paintWrist(s) {
    const { g, c } = wrist, W = c.width, H = c.height; sheet(wrist, s.bad > 1 ? RED : s.bad ? AMBER : 'rgba(244,230,200,.35)'); write(g, s.obj, 30, 12, W - 60, s.obj.length > 70 ? 34 : 42, SMALL, CREAM); write(g, s.ear, 30, H - 84, W - 60, 38, BIG, s.bad > 1 ? RED : s.bad ? AMBER : 'rgba(244,230,200,.6)'); if (s.kit) write(g, s.kit, W - 30, H - 136, W, 36, SMALL, AMBER, 'right'); wrist.t.needsUpdate = true;
  }

  // ── which way it is, how far you point, and the dark at the edges ──
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 0.085], [0.06, -0.035], [0, 0.0], [-0.06, -0.035]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); arrow.renderOrder = 59; arrow.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0026, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, toneMapped: false })), dot = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0xffe2ad, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false })); beam.renderOrder = 61; dot.renderOrder = 62; beam.visible = dot.visible = false;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { edge: { value: 0 }, dark: { value: 0 }, hurt: { value: 0 } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float edge, dark, hurt; varying vec3 d; void main() { float a = acos(clamp(-normalize(d).z, -1.0, 1.0)), e = smoothstep(mix(1.05, 0.34, edge), mix(1.30, 0.66, edge), a) * step(0.01, edge), h = smoothstep(0.25, 0.85, a) * hurt; gl_FragColor = vec4(vec3(0.30, 0.02, 0.01) * h * (1.0 - dark), max(max(e, dark), h * 0.8)); }' })); shell.renderOrder = 70; shell.frustumCulled = false; group.add(arrow, beam, dot, shell);

  let gy = null, was = '', kit = 0, ox = 0, oy = 0;
  return {
    group, shell: shell.material.uniforms, get open() { return menu.m.visible; }, get hot() { return at; }, /** where a button is, in the world */ spot(name, o) { const i = items.find((k) => k.r.big === name); if (!i) return null; menu.m.updateMatrixWorld(); return menu.m.localToWorld(o.set(((i.x + i.w / 2) / menu.c.width - 0.5) * menu.w, (0.5 - (i.y + i.h / 2) / menu.c.height) * menu.h, 0)); }, get label() { return items[at] ? items[at].r.big : ''; },
    /** head: where the eyes are. yaw, pitch: which way they look */
    update(dt, { head, yaw, pitch, hand, state }) {
      if ((kit -= dt) <= 0) {      // a few times a second is as fast as anybody reads
        kit = 0.12; const P = read(), s = P ? JSON.stringify([P.id, P.head, P.lines, P.pairs, P.rows.map((r) => [r.big, r.low, r.on])]) + at : ''; if (s !== sig) { if (P) paint(P); if (P && (!sig || !menu.m.visible || P.id !== was)) this.front(menu.m, head, yaw, 1.75, -0.06); sig = s; was = P ? P.id : ''; } menu.m.visible = !!P; if (!P) { items = []; at = -1; }
        const L = glassText(), gs = JSON.stringify(L); if (gs !== glass.was) { glass.was = gs; paintGlass(L); } glass.m.visible = L.length > 0;
        const st = $('tnt').children.length, live = [...$('tnt').children].filter((e) => !e.classList.contains('no')).length, w = { obj: text($('obj')), ear: text($('earWord')), bad: $('ear').className === 'hunt' ? 2 : $('ear').className === 'near' ? 1 : 0, kit: [text($('ammo')), st ? `TNT ${live}` : ''].filter(Boolean).join('   ') }, ws = JSON.stringify(w); if (ws !== wrist.was) { wrist.was = ws; paintWrist(w); }
      }
      if (glass.m.visible) { const to = yaw; if (gy === null || Math.abs(wrapAngle(to - gy)) > 1.4) gy = to; gy = wrapAngle(gy + wrapAngle(to - gy) * damp(3.2, dt)); const e = clamp(-pitch * 0.6 - 0.27, -0.85, 0.25), c = Math.cos(e) * 1.9; glass.m.position.set(head.x + Math.sin(gy) * c, head.y + Math.sin(e) * 1.9, head.z + Math.cos(gy) * c); glass.m.lookAt(head); } else gy = null;
      wrist.m.visible = !!hand && state === 'play'; if (wrist.m.visible) { wrist.m.position.copy(hand.at); wrist.m.quaternion.copy(hand.q); }
      const T = G.threat, o = +$('threat').style.opacity || 0; arrow.visible = o > 0 && state === 'play'; if (arrow.visible) { arrow.material.opacity = o; arrow.position.set(head.x + Math.sin(yaw) * 0.75, head.y - 0.42, head.z + Math.cos(yaw) * 0.75); arrow.rotation.y = T.bearing; }
      shell.position.copy(head);
    },
    turnShell(quat) { shell.quaternion.copy(quat); },
    front(m, head, yaw, d, up) { m.position.set(head.x + Math.sin(yaw) * d, head.y + up, head.z + Math.cos(yaw) * d); m.rotation.set(0, yaw + Math.PI, 0); }, again() { sig = ''; menu.m.visible = false; },
    /** a line out of his hand, onto the board or onto the world. Returns whether it is on the board */
    point(from, dir, far = 30, show = true) {
      let d = far; at = -1; let on = false; if (menu.m.visible) { menu.m.updateMatrixWorld(); n.set(0, 0, 1).transformDirection(menu.m.matrixWorld); const k = dir.dot(n); if (k < -0.05) { const t = v.subVectors(menu.m.position, from).dot(n) / k; if (t > 0) { menu.m.worldToLocal(v.copy(from).addScaledVector(dir, t)); ox = (v.x / menu.w + 0.5) * menu.c.width; oy = (0.5 - v.y / menu.h) * menu.c.height; if (ox > 0 && oy > 0 && ox < menu.c.width && oy < menu.c.height) { d = t; on = true; at = items.findIndex((i) => ox >= i.x && ox <= i.x + i.w && oy >= i.y && oy <= i.y + i.h); } } } }
      beam.visible = show && menu.m.visible; if (beam.visible) { beam.position.copy(from); beam.quaternion.setFromUnitVectors(n.set(0, 0, 1), dir); beam.scale.set(1, 1, Math.min(d, 4)); } dot.visible = show && (menu.m.visible ? on : d < far); if (dot.visible) { dot.position.copy(from).addScaledVector(dir, d); dot.quaternion.copy(shell.quaternion); dot.scale.setScalar(0.0045 * d); } return on;
    },
    mark(p, head) { dot.visible = !!p; if (p) { dot.position.copy(p); dot.quaternion.copy(shell.quaternion); dot.scale.setScalar(0.0030 * Math.max(1, p.distanceTo(head))); } },
    press() { const i = items[at]; if (!i) return false; i.r.go((ox - i.x) / i.w); kit = 0; return true; },
    get wristMesh() { return wrist.m; },
    dispose() { for (const b of [menu, glass, wrist]) { b.t.dispose(); b.m.geometry.dispose(); b.m.material.dispose(); } },
  };
}

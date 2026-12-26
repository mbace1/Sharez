// ONE DRAW FOR THE WHOLE CREW.
//
// A rider is a dozen stiff pieces that move against each other: body, head, hat, legs, two arms, the ring they sit in.
// Drawn one by one, six riders were most of what a phone had to draw. Here every piece of every rider sits in ONE
// geometry, each vertex knows which piece it belongs to, and the pieces themselves stay in the scene as they were: the
// view moves, turns, squashes and hides them exactly as before, they just are not drawn themselves any more.
//
//   const crew = new OneDraw(THREE, material);  crew.take(mesh) ...  add(crew.mesh())
//
// Only for stiff meshes with one plain material: colours come from the vertices, or from the material if it has none.
export class OneDraw {
  constructor(THREE, mat, { receive = false } = {}) { this.T = THREE; this.mat = mat; this.receive = receive; this.parts = []; this.who = []; }

  /** This mesh, or every mesh in a list, is drawn with the others from now on. Hide or move it, or what it hangs on, as usual. */
  take(...list) { list.forEach((l, k) => { for (const m of [l].flat()) if (m?.isMesh && !this.parts.includes(m)) { this.parts.push(m); this.who.push(k); } }); return this; }

  mesh() {
    const { T, parts } = this, each = parts.map(m => m.geometry.index ? m.geometry.toNonIndexed() : m.geometry), n = each.reduce((a, g) => a + g.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), part = new Uint16Array(n * 4), own = new Float32Array(n * 4);
    let at = 0; const from = [];
    each.forEach((g, i) => {
      from[this.who[i]] ??= at;
      const { position: p, normal, color } = g.attributes, c = parts[i].material.color;
      pos.set(p.array, at * 3); nor.set(normal.array, at * 3);
      for (let k = 0; k < p.count; k++) {
        const j = (at + k) * 3, paint = color && parts[i].material.vertexColors;
        col[j] = c.r * (paint ? color.getX(k) : 1); col[j + 1] = c.g * (paint ? color.getY(k) : 1); col[j + 2] = c.b * (paint ? color.getZ(k) : 1);
        part[(at + k) * 4] = i; own[(at + k) * 4] = 1;
      }
      at += p.count; parts[i].layers.disableAll();
    });
    const g = new T.BufferGeometry(), set = (name, a, w) => g.setAttribute(name, new T.BufferAttribute(a, w));
    set('position', pos, 3); set('normal', nor, 3); set('color', col, 3); set('skinIndex', part, 4); set('skinWeight', own, 4);
    // its own copy of the paint: a material that is drawn both ways in one frame is looked up again every time it changes
    const mat = this.mat.clone(); mat.vertexColors = true; mat.color.set('#ffffff'); mat.onBeforeCompile = this.mat.onBeforeCompile;
    const m = new T.SkinnedMesh(g, mat), rig = new T.Skeleton(parts, parts.map(() => new T.Matrix4()));
    rig.update = () => {
      const out = rig.boneMatrices;
      for (let i = 0; i < parts.length; i++) {
        let on = true; for (let o = parts[i]; o; o = o.parent) if (!o.visible) { on = false; break; }
        if (on) parts[i].matrixWorld.toArray(out, i * 16); else out.fill(0, i * 16, i * 16 + 16);          // hidden: no size at all
      }
      if (rig.boneTexture) rig.boneTexture.needsUpdate = true;
    };
    // one stretch of the list for each rider: whoever this lens cannot see is left out, and neighbours are drawn together
    m.material = [mat]; from.push(n);
    m.only = seen => { g.clearGroups(); for (let k = 0, a = -1; k < from.length; k++) { const on = k < from.length - 1 && seen(k); if (on && a < 0) a = from[k]; if (!on && a >= 0) { g.addGroup(a, from[k] - a, 0); a = -1; } } };
    m.only(() => true); m.bind(rig, new T.Matrix4()); m.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); m.boundingBox = new T.Box3();
    m.frustumCulled = false; m.castShadow = true; m.receiveShadow = this.receive; m.name = 'one-draw';
    return m;
  }
}

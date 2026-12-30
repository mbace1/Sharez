import * as T from './vendor/three.module.min.js'

// One download per sheet. Independent mip chains keep the gutters out of distant rooftops.
const load = (name) =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = new URL('./art/' + name + '.webp?v=6.1', import.meta.url)
  })
const [atlas, foliage, field] = await Promise.all(['masonry', 'copse', 'meadow'].map(load))
export const meadow = field
function quadrant(image, n, repeat = false) {
  const surface = document.createElement('canvas'),
    s = (surface.width = surface.height = 512)
  const p = surface.getContext('2d', { willReadFrequently: true })
  p.fillStyle = repeat ? '#cfaf8d' : '#0000'
  p.fillRect(0, 0, s, s)
  if (image) {
    const half = image.width * 0.5
    p.drawImage(image, (n % 2) * half + 3, Math.floor(n / 2) * half + 3, half - 6, half - 6, 0, 0, s, s)
  }
  const t = new T.CanvasTexture(surface)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
const surfaces = ['limestone', 'slateRoof', 'oak', 'ivyStone']
const maps = surfaces.map((_, i) => quadrant(atlas, i, true))
export function decorate(shader) {
  surfaces.forEach((key, i) => (shader.uniforms[key] = { value: maps[i] }))
  shader.vertexShader =
    'varying vec3 stonePosition;varying vec3 stoneLocal;varying vec3 stoneNormal;varying vec2 stoneUV;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
 #include <project_vertex>
 stoneUV=uv;
 stoneLocal=position;
 stoneNormal=normal;
 #ifdef ARCHITECTURE
 stonePosition=(instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 stonePosition=position;
 #endif
 `,
    )
  shader.fragmentShader =
    'varying vec3 stonePosition;varying vec3 stoneLocal;varying vec3 stoneNormal;varying vec2 stoneUV;uniform sampler2D limestone,slateRoof,oak,ivyStone;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 pigment=diffuseColor.rgb;
 vec3 axis=abs(stoneNormal);
 vec3 p=stonePosition;
 // Continuous courses, including across adjacent destructible blocks.
 vec2 masonryUV=(axis.y>.86 ? p.xz : vec2(axis.x>axis.z?p.z:p.x,p.y))*vec2(.65,.67);
 #ifdef ARCHITECTURE
 bool ashlar=pigment.r>.49 && pigment.g>.37 && pigment.b>.22 && pigment.b<.66;
 bool roof=distance(pigment,vec3(.08438,.11954,.13563))<.004;
 #else
 bool ashlar=false,roof=false;
 #endif
 bool timber=distance(pigment,vec3(.1912,.0823,.0382))<.005;
 if(ashlar){
   vec3 rock=texture2D(limestone,masonryUV).rgb;
   float wet=(1.-smoothstep(.0,.86,p.y))*(.4+.31*sin(1.7*p.x+2.6*p.z));
   vec3 lived=texture2D(ivyStone,masonryUV*vec2(.8,.635)).rgb;
   diffuseColor.rgb=mix(rock,lived,wet)*vec3(1.03,1.08,1.14)*(.82+.305*pigment);
 }else if(roof){
   vec2 st=vec2(p.x*.75,p.y*.914);
   diffuseColor.rgb=texture2D(slateRoof,st).rgb*vec3(.88,1.04,1.16);
 }else if(timber){
   diffuseColor.rgb=texture2D(oak,masonryUV*.93).rgb*vec3(1.28,1.14,1.);
 }
 #ifdef ARCHITECTURE
 float baseShade=.83+.17*smoothstep(-.5,.23,stoneLocal.y);
 diffuseColor.rgb*=baseShade*(.70+.30*smoothstep(0.,.71,p.y));
 #else
 if(!timber)diffuseColor.rgb*=.84+.57*texture2D(oak,p.xz*.87+p.y*.63).r;
 #endif
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
 outgoingLight+=rim*.108*diffuseColor.rgb*vec3(1.,.945,.84);
 outgoingLight+=vec3(.013,.015,.017)*(.9-.35*normal.y);
 #include <opaque_fragment>
 `,
      )
}

// Batches of painted details. The tree root stays planted as the orthographic
// camera orbits, and the crown is shortened at high viewing angles.
const leaves = [0, 1, 2, 3].map((n) => quadrant(foliage, n))
const flat = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)
const materials = leaves.map(
  (map) => new T.MeshBasicMaterial({ map, alphaTest: 0.41, alphaToCoverage: true, side: T.DoubleSide }),
)
const m = new T.Matrix4(),
  p = new T.Vector3(),
  q = new T.Quaternion(),
  sc = new T.Vector3()
export class Garden extends T.Group {
  constructor() {
    super()
    this.patches = [[], [], [], []]
  }
  plant(type, x, y, z, w, h, color = 0xffffff, yaw = null) {
    this.patches[type].push({ x, y, z, w, h, color, yaw })
  }
  build() {
    this.patches.forEach((a, i) => {
      if (!a.length) return
      const patch = new T.InstancedMesh(flat, materials[i], a.length)
      patch.userData.species = i
      patch.frustumCulled = false
      a.forEach((item, j) => patch.setColorAt(j, new T.Color(item.color)))
      this.add(patch)
    })
  }
  orient(camera) {
    if (this.last && this.last.angleTo(camera.quaternion) < 0.001) return
    this.last = camera.quaternion.clone()
    const pitch = Math.abs(camera.matrixWorld.elements[9])
    const axis = new T.Vector3(0, 1, 0)
    for (let patch of this.children) {
      const n = patch.userData.species
      this.patches[n].forEach(({ x, y, z, w, h, yaw }, i) => {
        if (yaw === null) q.copy(camera.quaternion)
        else q.setFromAxisAngle(axis, yaw)
        const elev = n < 2 ? 1 - pitch * 0.17 : 1
        p.set(x, y, z)
        sc.set(w, h * elev, 1)
        patch.setMatrixAt(i, m.compose(p, q, sc))
      })
      patch.instanceMatrix.needsUpdate = true
    }
  }
}

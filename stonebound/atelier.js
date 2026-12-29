import * as T from './vendor/three.module.min.js'

// One download per sheet. Independent mip chains keep the gutters out of distant rooftops.
const load = (name) =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = new URL('./art/' + name + '.webp', import.meta.url)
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
const surfaces = ['limestone', 'slateRoof', 'oak', 'tileRoof']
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
    'varying vec3 stonePosition;varying vec3 stoneLocal;varying vec3 stoneNormal;varying vec2 stoneUV;uniform sampler2D limestone,slateRoof,oak,tileRoof;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 pigment=diffuseColor.rgb;
 vec3 axis=abs(stoneNormal);
 vec2 masonryUV=vec2(dot(stonePosition.xz,vec2(.38,.38)),stonePosition.y*.42);
 if(axis.y>.8)masonryUV=stonePosition.xz*.29;
 // Moving meshes are baked in model space. Keep canvas sails and shields free of brick and shingles.
 #ifdef ARCHITECTURE
 bool isAshlar=pigment.r>.51&&pigment.g>.37&&pigment.b>.20&&pigment.b<.73;

 bool azure=pigment.b>.18&&pigment.b>pigment.g*1.94;
 bool clay=pigment.r>.32&&pigment.r>pigment.g*3.1&&pigment.b<.062;
 #else
 bool isAshlar=false, azure=false, clay=false;
 #endif
 bool timber=abs(pigment.r-.305)<.04&&pigment.g<.13&&pigment.b<.06;
 bool gilded=pigment.r>.86&&pigment.g>.33&&pigment.b<.14;
 if(isAshlar){
 vec3 sampleCol=texture2D(limestone,masonryUV).rgb;
 diffuseColor.rgb=mix(pigment,sampleCol*vec3(1.05,1.2,1.4),.63);
 }else if(azure||clay){
 vec2 st=vec2(stoneUV.x*3.,stoneUV.y*.24+.034);
 if(axis.y>.999) st=vec2(stonePosition.z*.83,stonePosition.y*.83);
 vec3 glaze=azure?texture2D(slateRoof,st).rgb:texture2D(tileRoof,st).rgb;
 diffuseColor.rgb=mix(pigment,glaze,.86);
 }else if(timber){
 diffuseColor.rgb=mix(pigment,texture2D(oak,masonryUV*1.25).rgb,.64);
 }
 float baseShade=.73+.27*smoothstep(-.5,.23,stoneLocal.y);
 #ifndef ARCHITECTURE
 baseShade=1.;
 if(!gilded&&!timber)diffuseColor.rgb*=.72+.35*texture2D(oak,stonePosition.xz*.86+stonePosition.y*.57).r;
 #endif
 float bounce=.77+.23*smoothstep(0.,1.05,stonePosition.y);
 diffuseColor.rgb*=baseShade*bounce;
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 vec3 toEye=normalize(vViewPosition);
 float rim=pow(1.-clamp(dot(toEye,normal),0.,1.),3.);
 outgoingLight+=rim*.24*diffuseColor.rgb*vec3(1.,.945,.84);
 if(gilded){
 float spec=pow(max(0.,dot(normal,normalize(vec3(-.6,.68,.44)))),12.);
 outgoingLight+=vec3(1.,.52,.083)*(.16+.96*spec+.24*rim);
 }
 outgoingLight+=vec3(.014,.019,.045)*(.8-.5*normal.y);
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

import { meadow, Garden } from './atelier.js?v=6.4'
import * as T from './vendor/three.module.min.js'
import { Kit, seedRandom, sin, cos, tau, PI, wood, stone, cream, red, iron, gold } from './models.js?v=6.4'
import { sites, X, Z, N } from './campaign.js?v=6.4'
export function texture(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return [c.getContext('2d', { willReadFrequently: true }), t]
}
function ground(realm, trees) {
  const [p, t] = texture(1536),
    r = seedRandom(500 + realm)
  const snow = realm === 3
  p.fillStyle = ['#a2bf65', '#e6b753', '#8fb46b', '#d4e4ee', '#a28778'][realm]
  p.fillRect(0, 0, 1536, 1536)
  p.scale(1536 / 20, 1536 / 20)
  p.translate(10, 10)
  function wash(x, z, radius, color) {
    const g = p.createRadialGradient(x, z, 0, x, z, radius)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    p.fillStyle = g
    p.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
  }
  function dab(x, z, w, h, color, angle = 0) {
    p.fillStyle = color
    p.beginPath()
    p.ellipse(x, z, w, h, angle, 0, tau)
    p.fill()
  }
  for (let i = 0; i < 224; i++)
    wash(
      r() * 20 - 10,
      r() * 20 - 10,
      0.6 + r() * 3,
      i % 2 ? (snow ? '#ffffffb0' : '#fff79e58') : '#184b543a',
    )
  for (let j = 0; j < 8000; j++) {
    const x = r() * 20 - 10,
      z = r() * 20 - 10
    dab(x, z, 0.04 + r() * 0.21, 0.02 + r() * 0.057, j % 2 ? '#fffbd821' : '#21415111', r() - 0.5)
  }

  for (let j = 0; j < 4; j++) {
    p.save()
    p.rotate((j * PI) / 2)
    p.lineJoin = p.lineCap = 'round'
    for (let k = 0; k < 3; k++) {
      p.strokeStyle = [
        snow ? '#8aacc3' : '#ab855a',
        snow ? '#aabdc8' : '#d6a86c',
        snow ? '#bccfd6' : '#edc789',
      ][k]
      p.lineWidth = [1.06, 0.92, 0.73][k]
      p.beginPath()
      p.moveTo(0, 0)
      p.bezierCurveTo(0, 3, -0.4, 4, 0, 5.4)
      p.bezierCurveTo(0.56, 7.44, -0.64, 8, 0, 10)
      p.stroke()
    }
    for (let k = 0; k < 320; k++) {
      let z = r() * 10,
        x = (r() - 0.5) * 1.46 + 0.15 * sin(z * 1.45 - 2)
      dab(x, z, 0.055 + r() * 0.12, 0.028 + r() * 0.064, r() < 0.5 ? '#ffecb95c' : '#7050432d', r())
    }
    p.restore()
  }
  for (const i of [180, ...sites.map((s) => s.id)]) {
    const x = X(i),
      z = Z(i),
      rad = i === 180 ? 2.45 : 1.28
    dab(x, z, rad, rad, snow ? '#c5ced5' : '#cfa873')
    for (let n = 0; n < 122; n++) {
      let a = n * 0.23,
        d = r() * rad
      dab(x + d * sin(a), z + d * cos(a), 0.13, 0.09, n % 2 ? '#ffe9b657' : '#56453314', a)
    }
    wash(x, z, rad + 0.45, '#48382e9f')
  }
  if (meadow) {
    p.save()
    p.globalAlpha = [0.96, 0.78, 0.84, 0.39, 0.66][realm]
    p.filter = [
      'saturate(.65) brightness(1.03)',
      'sepia(.53) hue-rotate(-19deg)',
      'hue-rotate(25deg)',
      'grayscale(1)',
      'sepia(.6) hue-rotate(-43deg)',
    ][realm]
    p.drawImage(meadow, -10, -10, 20, 20)
    p.restore()
  }
  for (const [x, z, s] of trees) {
    wash(x, z, s * 1.25, '#142d37cc')
    wash(x + 0.58 * s, z - 0.36 * s, s * 0.87, '#12273394')
  }
  return t
}
export function sea() {
  const m = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, lava: { value: 0 } },
    vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float t,lava;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 d=abs(p);float shore=max(d.x,d.y)-10.24;
 // Broken turquoise shelves, reflected sunlight and narrow bands of surf.
 vec2 q=p+vec2(.21*sin(2.2*p.y+.6*t),.17*sin(1.7*p.x-.81*t));
 float swell=noise(p*.57+vec2(.09*t,0.))+.4*noise(p*1.74-.17*t);
 float small=noise(p*vec2(2.,6.)+vec2(.39*t,-.58*t)+swell);
 float r=shore+.87*swell+.22*small;
 float wave=sin(5.5*r+1.55*t+2.*swell);
 vec3 c=mix(vec3(.203,.31,.335),vec3(.29,.437,.445),1.-smoothstep(1.,11.,r));
 c=mix(c,vec3(.427,.554,.501),1.-smoothstep(.0,3.8,r));
 c+=.086*(swell-.67)+.046*small+(.028+.027*wave)*(1.-smoothstep(1.,5.,r));
 float foam=(1.-smoothstep(.1,2.1,r))*smoothstep(.49,1.,wave+.55*small);
 c=mix(c,vec3(.91,.995,.926),foam*.52);
 vec2 a=vec2(dot(q,vec2(.73,.68)),dot(q,vec2(-.68,.73)));
 float glint=noise(a*vec2(1.4,11.)+vec2(.11*t,-1.15*t));
 float strand=abs(sin(4.6*q.x-1.6*q.y+.7*t)+cos(4.5*q.y+q.x-.55*t));
 float shallows=1.-smoothstep(.2,4.2,r);
 c+=vec3(.05,.074,.054)*shallows*(1.-smoothstep(.035,.21,strand))*(.36+.64*small);
 c+=vec3(.43,.42,.33)*smoothstep(.78,.97,glint)*(.15+.85*smoothstep(.42,.88,swell));
 float edge=abs(sin(3.2*r+1.23*t+2.6*small));
 c=mix(c,vec3(.88,1.,.96), .36*shallows*(1.-smoothstep(.025,.16,edge)));
 c+=vec3(.48,.44,.33)*smoothstep(.82,.99,small)*smoothstep(.68,1.1,swell);
 vec3 lavaC=mix(vec3(.247,.246,.243),vec3(.53,.394,.257),smoothstep(.81,1.04,swell+.08*small));
 gl_FragColor=vec4(mix(c,lavaC,lava),1.);}`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(200, 200), m)
  plane.rotation.x = -PI / 2
  plane.position.y = -0.83
  return plane
}
export function buildWorld(root, realm) {
  const b = new Kit(),
    r = seedRandom(5314 + realm),
    trees = []
  const snow = realm === 3,
    autumn = realm === 1
  const land = [0x8e9b64, 0xdbae51, 0x93af64, 0xd4e7ef, 0x987873][realm]
  const bark = 0x663e31
  const garden = new Garden()
  function tree(x, z, s, fir) {
    trees.push([x, z, s])
    const tint = snow ? 0xb7e6ff : autumn ? 0xffba57 : realm === 4 ? 0xfa8868 : 0xffffff
    garden.plant(fir ? 1 : 0, x, -0.06, z, (fir ? 2.45 : 2.35) * s, (fir ? 3.5 : 2.66) * s, tint)
    garden.plant(3, x + 0.41 * s, 0.02, z + 0.23 * s, 1.04 * s, 0.88 * s, tint)
    if (snow) b.rock(x, 0.18, z, 1.4, 0.48, 1.08, 0xfffcfa)
  }
  const cliff = [0x917567, 0x776265, 0xb38c6a, 0x947b6d]
  // Successive strata break up the square outline of the playable grid.
  for (let side = 0; side < 4; side++)
    b.at(0, 0, 0, (side * PI) / 2, 1, () => {
      for (let k = -15; k <= 15; k++) {
        let x = k * 0.675,
          z = 9.79 + r() * 0.36
        const toe = 0.22 + 0.4 * (0.5 + 0.5 * sin(k * 0.72 + side))
        b.round(
          x,
          -0.79,
          z + toe * 0.3,
          1.22 + r() * 0.45,
          1.39 + r() * 0.12,
          cliff[(k + 15) % 4],
          0.85,
          7,
          k * 0.3,
        )
        b.rock(x - 0.13, -0.45, z + 0.3, 1.34, 0.66, 0.85, 0xc0a284, k * 0.34)
        b.rock(x + 0.08, -0.79, z + toe, 1.42, 0.65, 0.95, 0x71686c, k * 0.19)
        if (k % 3 === 0) {
          let a = (side * PI) / 2
          garden.plant(
            3,
            x * cos(a) + (z + 0.38) * sin(a),
            -0.69,
            (z + 0.38) * cos(a) - x * sin(a),
            1.13,
            0.91,
          )
        }
        b.rock(x, -0.13, z, 0.97, 0.26, 1.22, land, 0.02 * k)
        b.rock(x + 0.22, -0.8, z + 0.54 + r() * 0.52, 0.24 + r() * 0.9, 0.64, 0.59, 0x7d716b, k)
      }
    })
  for (let sx of [-1, 1])
    for (let sz of [-1, 1]) {
      for (let k = 0; k < 12; k++) {
        let x = sx * (8.1 + r() * 1.75),
          z = sz * (8.1 + r() * 1.8)
        if (k % 2 === 0) tree(x, z, 0.57 + r() * 0.7, snow || k < 6)
        else garden.plant(3, x, 0, z, 1.6, 1.32)
      }
      for (let k = 0; k < 4; k++) {
        let d = k * 1.38 + 2.42
        tree(sx * 9.72, sz * d, 0.4 + r() * 0.55, k % 2)
        const tall = 0.49 + r() * 0.58
        if (realm === 0 && sz < 0 && d < 6.4) garden.plant(3, sx * d, 0, -9.6, 1.4, 0.85)
        else tree(sx * d, sz * 9.76, tall, k % 2)
      }
    }
  b.box(0, -0.66, 0, 19.94, 1.3, 19.94, 0x856255)
  const tex = ground(realm, trees)
  const floor = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshLambertMaterial({ map: tex }))
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  floor.userData.own = true
  root.add(floor)
  // Hedges and fences border the fields, leaving the central ring readable.
  for (let sign of [-1, 1])
    for (let dir of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const x = (5.74 + k * 0.56) * sign,
          z = dir * 7.85
        b.box(x, 0.25, z, 0.086, 0.51, 0.087, wood)
        if (k < 4) for (let y of [0.15, 0.38]) b.box(x + 0.28 * sign, y, z, 0.58, 0.075, 0.075, 0xb87b4c)
        for (let a = 0; a < 4; a++)
          b.rock(
            x + r() * 0.4,
            0.15,
            z + 0.24 * dir + r() * 0.27,
            0.49,
            r() * 0.48 + 0.26,
            0.48,
            snow ? 0xf9fcff : autumn ? 0xd28321 : a % 2 ? 0x647848 : 0x889648,
            k,
          )
      }
    }
  for (let n = 0; n < 490; n++) {
    const x = (r() - 0.5) * 19.5,
      z = (r() - 0.5) * 19.5
    if (Math.min(Math.abs(x), Math.abs(z)) < 0.92 || Math.hypot(x, z) < 3.54) continue
    if (snow || n % 11 === 0) b.rock(x, 0.05, z, 0.2 + r() * 0.32, 0.24, 0.25, snow ? 0xf9ffff : 0xb49b77, n)
    else
      for (let j = 0; j < 3; j++) {
        b.round(x + 0.09 * j, 0.09, z + 0.039 * j, 0.046, 0.12, 0x7d8f4e, 0, 4, r(), 0, r() - 0.48)
        if (n % 3 === 0)
          b.rock(x + 0.09 * j, 0.12, z + 0.039 * j, 0.046, 0.041, 0.048, n % 2 ? 0xfff0c2 : 0xedd28d, n)
      }
  }
  if (realm === 0 || realm === 4) {
    for (let j = 0; j < 18; j++) {
      let a = j * 2.4,
        d = 20 + r() * 8,
        x = d * sin(a),
        z = d * cos(a)
      const radius = 1.25 + r() * 1.24
      for (let n = 0; n < 9; n++) {
        const a = n * 2.4,
          D = radius * Math.sqrt(n / 9)
        const u = x + D * sin(a),
          v = z + D * cos(a),
          h = 1.33 + r() * 0.9 - D * 0.34
        b.round(u, -0.94 + h * 0.31, v, radius * 1.1, h, cliff[n % 4], 0.67, 7, a)
        b.rock(u, -0.94 + h * 0.78, v, radius * 0.92, 0.5, radius * 0.94, land, n)
        garden.plant(3, u, -0.54, v + 0.55, 2.38, 1.72)
        garden.plant(3, u, -0.74 + h * 0.77, v + 0.19, 2.57, 1.86)
        if (n < 5) garden.plant(n % 2, u, h * 0.75 - 0.69, v, 2.34, 2.4 + 1.2 * r())
      }
    }
    if (!realm) {
      for (let side of [-1, 1]) {
        // Breakwaters beside the two piers, each with a stone harbor light.
        b.at(side * 8.15, 0, 12.35, 0, 1, () => {
          for (let j = 0; j < 9; j++) {
            const a = j * 2.4,
              d = Math.sqrt(j) * 0.41
            b.rock(d * sin(a), -0.77, d * cos(a), 1.53, 1.25, 1.6, cliff[j % 4], a)
          }
          b.round(0, -0.28, 0, 2.13, 0.78, stone, 0.83, 10)
          b.round(0, 0.15, 0, 1.89, 0.2, cream, 1, 12)
          for (let j = 0; j < 5; j++)
            b.round(0, 0.495 + 0.49 * j, 0, 1.39 - 0.123 * j, 0.498, j % 2 ? 0x92755f : cream, 0.91, 12)
          b.round(0, 2.76, 0, 1.3, 0.16, iron, 1, 12)
          b.round(0, 2.85, 0, 1.29, 0.072, gold, 1, 12)
          b.round(0, 3.2, 0, 0.78, 0.62, 0xffd860, 1, 10)
          for (let j = 0; j < 8; j++)
            b.box(0.409 * sin((j * PI) / 4), 3.2, 0.409 * cos((j * PI) / 4), 0.072, 0.63, 0.072, iron)
          b.round(0, 3.79, 0, 1.24, 0.62, red, 0, 12)
          b.rock(0, 4.12, 0, 0.18, 0.22, 0.18, gold)
          b.arch(0, 0.66, 0.665, 0.31, 0.81, 0.062, wood)
        })
      }
      for (let side of [-1, 1]) {
        const x = side * 5.38
        for (let k = 0; k < 4; k++) {
          const bx = x + 0.42 * side,
            bz = 10.4 + k * 0.63
          b.round(bx, 0.19, bz, 0.58, 0.64, wood, 1, 9)
          for (let h of [0, 0.38]) b.round(bx, h, bz, 0.61, 0.07, iron, 1, 9)
        }
        for (let k = 0; k < 16; k++)
          b.box(x, -0.19, 9.94 + k * 0.26, 1.76, 0.16, 0.245, k % 3 ? wood : 0xb27146)
        for (let k = 0; k < 5; k++)
          for (let q of [-1, 1]) {
            b.round(x + 0.8 * q, -0.48, 10 + k * 0.95, 0.19, 1.29, bark, 1, 8)
            b.round(x + 0.8 * q, 0.04, 10 + k * 0.95, 0.224, 0.16, cream, 1, 8)
          }
      }
    } else {
      for (let k = -4; k <= 4; k++) {
        let x = k * 1.98
        b.block(x, 0.88, -14.5, 2.02, 4, 1.65, 0x483a46)
        for (let j = -1; j < 2; j++) b.block(x + 0.67 * j, 3, -14.5, 0.4, 0.62, 1.65, 0x594453)
        if (k % 2 === 0) {
          b.round(x, 1.9, -14.5, 2.52, 6.17, 0x574858, 0.91, 9)
          b.round(x, 6.53, -14.5, 3.2, 3.44, red, 0, 9)
          b.box(x, 3, -13.31, 0.71, 2.56, 0.12, red)
        }
      }
    }
  } else {
    if (realm === 2) {
      for (let s of [-1, 1]) {
        b.box(0, -1, s * 29, 88, 1.64, 30, land)
        b.box(s * 28, -1, 0, 37, 1.56, 30, land)
        for (let j = 0; j < 19; j++) {
          let z = s * (9.72 + j * 0.25),
            y = sin(j * 0.175) * 0.32
          b.box(0, y, z, 2.29, 0.21, 0.24, wood)
          for (let q of [-1, 1]) {
            b.box(q * 1.1, y + 0.52, z, 0.11, 0.14, 0.265, bark)
            if (j % 3 === 0) b.box(q * 1.1, y - 0.15, z, 0.2, 1.75, 0.2, bark)
          }
        }
      }
    } else b.box(0, -1, 0, 100, 1.66, 100, land)
    for (let j = 0; j < 96; j++) {
      let a = j * 2.39,
        d = 15 + r() * 16,
        x = d * sin(a),
        z = d * cos(a)
      if (realm === 2 && Math.abs(z) < 15 && Math.abs(x) < 11) continue
      if (snow && j % 3 === 0) {
        let h = 3 + r() * 8
        b.round(x, h * 0.35, z, 6, h, 0x798798, 0, 7, a)
        b.round(x, h * 0.65, z, 2.49, h * 0.42, 0xf3ffff, 0, 7, a)
      } else if (autumn && j % 3 === 0) {
        for (let i = -5; i < 6; i++) b.box(x + 0.26 * i, 0, z, 0.201, 0.5, 2.95, i % 2 ? 0xf9c346 : 0xd98b30)
      } else tree(x, z, 0.6 + r() * 1.4, snow || j % 2)
    }
  }
  for (let n = 0; n < 26; n++) {
    let a = n * 2.39,
      d = 6.9 + r() * 2
    garden.plant(
      3,
      d * sin(a),
      0.018,
      d * cos(a),
      0.39 + r() * 0.89,
      0.42 + r() * 0.46,
      snow ? 0xc0eaff : 0xffffff,
    )
  }
  if (!snow) {
    for (const sign of [-1, 1]) {
      // Flowering orchard, with a way through for the siege engines.
      for (let k = 0; k < 4; k++) {
        tree(sign * (5.72 + 1.411 * (k % 2)), k < 2 ? -5.31 : 5.27, 0.421 + r() * 0.228, k === 0)
      }
    }
  }
  garden.build()
  root.add(garden)
  b.make(root)
  return garden
}

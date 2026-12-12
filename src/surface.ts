import { letters, note, random, limit, frequency, type Project } from './model.ts'

type Ink = CanvasRenderingContext2D
const tau = 2 * Math.PI
const metal = ['#805127', '#f9d890', '#fff2c2', '#c28136', '#ffe4a3', '#7b481e']
const ebony = ['#2b1d1b', '#56382a', '#825236', '#341e19', '#1e1110']
const gold = '#ecc580',
  blue = '#163b54',
  brick = '#ac4020'
function oval(g: Ink, x: number, y: number, r: number, color: string | CanvasGradient, v = r) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, r, v, 0, 0, tau)
  g.fill()
}
function ring(g: Ink, x: number, y: number, r: number, width: number, color: string) {
  g.strokeStyle = color
  g.lineWidth = width
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  g.stroke()
}
function fade(g: Ink, x: number, y: number, w: number, h: number, colors: string[]) {
  const q = g.createLinearGradient(x, y, x + w, y + h)
  colors.forEach((v, i) => q.addColorStop(i / (colors.length - 1), v))
  return q
}
const base = {
  Maple: [218, 148, 74],
  Cherry: [172, 75, 40],
  Walnut: [109, 62, 40],
}
// Sawn growth rings, bands of figured grain, fine pores and lacquer.
function veneer(g: Ink, p: Project) {
  const { width: w, height: h } = g.canvas
  const data = g.createImageData(w, h),
    pixels = data.data,
    seed = random(72)
  const tone = base[p.wood]
  let j = 0
  const drift = Float32Array.from({ length: 1024 }, () => seed() - 0.5)
  for (let y = 0; y < h; y++) {
    const v = y / h
    const bloom = Math.sin(v * 6.28) * 0.047
    for (let x = 0; x < w; x++) {
      const u = x / w
      const warp =
        u +
        0.005 * Math.sin(v * 8 + 9 * u) +
        0.0035 * Math.sin(6 * v + 29 * u) +
        0.0045 * Math.sin(8 * u - 2.1 * v)
      const knot = Math.sin(9 * warp + Math.sin(v * 3) + 0.6 * Math.cos(23 * u + 3 * v))
      const age = warp * 592 + knot * 2.7
      const fibre = Math.sin(age + 0.65 * Math.sin(age * 0.21)) * 0.5 + 0.5
      const pore = seed() - 0.5
      const band = drift[Math.floor(warp * 740) & 1023]
      const grain = 15 * band - 19 * fibre ** 7 + 6 * knot + 9 * Math.sin(89 * warp + v * 1.65) + 22 * pore
      const light = 1.07 + bloom - 0.33 * ((u - 0.42) ** 2 + (v - 0.41) ** 2)
      const wash = Math.max(0, 1 - Math.abs(u + 0.16 * v - 0.46) * 2) * 0.08
      for (let c = 0; c < 3; c++) pixels[j++] = (tone[c] + grain) * light + wash * (255 - tone[c])
      pixels[j++] = 255
    }
  }
  g.putImageData(data, 0, 0)
}

function leaf(g: Ink, length: number, color: string, half = 0.19) {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(0, 0)
  g.bezierCurveTo(-length * half * 1.5, -length * 0.28, -length * half, -length * 0.69, 0, -length)
  g.bezierCurveTo(length * half, -length * 0.63, length * half * 1.6, -length * 0.3, 0, 0)
  g.fill()
}
function star(g: Ink, x: number, y: number, r: number, color: string) {
  g.save()
  g.translate(x, y)
  for (let i = 0; i < 4; i++) {
    leaf(g, r, color, 0.22)
    g.rotate(tau / 4)
  }
  g.restore()
}
function rose(g: Ink, x: number, y: number, r: number) {
  g.save()
  g.translate(x, y)
  g.scale(r / 100, r / 100)
  oval(g, 0, 1, 112, '#ffe4a0')
  oval(g, 0, 0, 112, '#733a20')
  oval(g, 0, 0, 109, gold)
  oval(g, 0, 0, 106, blue)
  for (let i = 0; i < 56; i++) {
    g.save()
    g.rotate((i * tau) / 56)
    g.translate(0, -90)
    leaf(g, 14, i % 2 ? gold : '#f4dfb0', 0.29)
    oval(g, 0, -8, 1.9, i % 2 ? brick : blue)
    g.restore()
  }
  oval(g, 0, 0, 89, gold)
  oval(g, 0, 0, 86, brick)
  oval(g, 0, 0, 81, '#552311')
  oval(g, 0, 0, 78, fade(g, -17, -83, 9, 180, ['#040d14', '#111b22', '#182d31']))
  ring(g, 0, 0, 76, 2, '#653825')
  // A floral rose sawn from the top. Narrow links keep the lattice connected.
  for (let i = 0; i < 12; i++) {
    g.save()
    g.rotate((i * tau) / 12)
    g.translate(0, 2)
    leaf(g, 82, '#623018', 0.19)
    g.translate(0, -3)
    leaf(g, 82, gold, 0.17)
    g.translate(0, -14)
    leaf(g, 58, '#142327', 0.14)
    g.translate(0, -32)
    leaf(g, 16, '#e1a95e', 0.17)
    g.restore()
  }
  ring(g, 0, 0, 39, 2.4, gold)
  oval(g, 0, 0, 19, brick)
  ring(g, 0, 0, 19, 2, gold)
  for (let i = 0; i < 8; i++) {
    g.rotate(tau / 8)
    leaf(g, 16, gold, 0.3)
  }
  oval(g, 0, 0, 5, blue)
  g.restore()
}

function branch(g: Ink, x: number, y: number, length: number, flip: number, pale: boolean) {
  g.save()
  g.translate(x, y)
  g.scale((length / 235) * flip, length / 235)
  const ink = pale ? '#efd196' : '#592f21'
  g.strokeStyle = ink
  g.lineWidth = 1.6
  const height = (t: number) => Math.sin(t * 5.7) * 24
  g.beginPath()
  for (let i = 0; i <= 235; i++) g.lineTo(i, height(i / 235))
  g.stroke()
  for (let i = 1; i <= 13; i++) {
    const q = i / 14,
      h = height(q)
    g.save()
    g.translate(q * 235, h)
    g.rotate(i % 2 ? 0.81 : 2.2)
    const size = 17 + 24 * Math.sin(q * 2.7)
    leaf(g, size, ink, 0.19)
    leaf(g, size * 0.8, pale ? '#90502d' : '#cc874a', 0.1)
    g.translate(6, -size * 0.65)
    oval(g, 0, 0, 2.5, ink)
    g.restore()
  }
  g.save()
  g.translate(235, height(1))
  for (let i = 0; i < 8; i++) {
    g.rotate(tau / 8)
    leaf(g, 15, ink, 0.29)
  }
  oval(g, 0, 0, 5, gold)
  g.restore()
  g.restore()
}

function peg(g: Ink, x: number, y: number, r: number, i: number) {
  oval(g, x + 2, y + 4, r + 2, '#2f13066a')
  oval(g, x, y, r + 1.6, '#582c17')
  oval(g, x, y, r, fade(g, x - r, y - r, 2 * r, 1.4 * r, metal))
  ring(g, x, y, r * 0.76, 1, '#72431c')
  oval(g, x, y, r * 0.54, fade(g, x - r * 0.6, y - r * 0.6, r * 1.2, r * 1.2, metal))
  g.save()
  g.translate(x, y)
  g.rotate(0.66 + i * 2.14)
  g.fillStyle = '#653a21'
  g.fillRect(-r * 0.34, -0.8, r * 0.68, 1.6)
  g.restore()
}

const anchor = (i: number, w: number) => (0.075 + (i * 0.85) / 9) * w
const bridge = (x: number, w: number, h: number) =>
  h * (0.15 + (0.087 * x) / w - 0.019 * Math.sin((x / w) * Math.PI))
function rail(g: Ink, w: number, h: number, top: boolean) {
  const y = (x: number) => (top ? bridge(x, w, h) : h * 0.807)
  const from = w * 0.045,
    to = w * 0.955
  for (const [delta, size, tone] of [
    [5, 17, '#3e190959'],
    [0, 16, '#341d16'],
    [-2, 11, '#815333'],
    [-3, 7, '#4e2f1e'],
    [-4, 3, '#ebc584'],
    [-5, 1.5, '#fff2bf'],
  ] as const) {
    g.beginPath()
    for (let x = from; x <= to; x += 2) g.lineTo(x, y(x) + delta)
    g.strokeStyle = tone
    g.lineWidth = size
    g.lineCap = 'round'
    g.stroke()
  }
}

function decorate(g: Ink, p: Project, w: number, h: number) {
  g.save()
  const r = Math.min(w * 0.121, h * 0.189)
  const y = h * 0.501
  rose(g, w / 2, y, r)
  for (const side of [-1, 1]) {
    const offset = w / 2 + side * r * 1.35
    branch(g, offset, y, 0.234 * w, side, p.wood !== 'Maple')
    for (let k = 0; k < 8; k++) {
      const hue = p.wood === 'Maple' ? '#683e25' : '#f1cd90'
      const progress = k / 8
      star(
        g,
        offset + side * progress * 0.3 * w,
        y + Math.sin(k * 2.24) * 33 + (k % 2 ? -0.18 : 0.18) * h,
        k % 3 ? 4.3 : 8.5,
        hue,
      )
    }
  }
  // Fitted end caps with thin brass purfling on the rim.
  const cap = new Path2D()
  cap.moveTo(0, 0)
  cap.lineTo(w, 0)
  for (let i = 100; i >= 0; i--) cap.lineTo((i * w) / 100, bridge((i * w) / 100, w, h) - 14)
  cap.lineTo(0, 0)
  g.fillStyle = fade(g, 0, 0, 0, h * 0.22, ebony)
  g.fill(cap)
  g.strokeStyle = '#ffda91'
  g.lineWidth = 2
  g.stroke(cap)
  g.fillStyle = fade(g, 0, 0.79 * h, 0, h * 0.21, ebony)
  g.fillRect(0, 0.808 * h, w, 0.21 * h)
  g.fillStyle = '#231813'
  g.fillRect(0, 0.878 * h, w, 0.14 * h)
  g.fillStyle = fade(g, 0, h * 0.882, w, 0, ['#73412a', '#421f12', '#764129', '#361917'])
  g.fillRect(0, 0.887 * h, w, h * 0.12)
  for (let i = 0; i < 6; i++) {
    g.beginPath()
    g.roundRect(2 + i * 3, 2 + i * 3, w - 4 - i * 6, h - 4 - i * 6, 39 - i * 2.5)
    g.strokeStyle = ['#492318', '#a65221', '#d29950', '#6c331e', '#f2ca78', '#58331b'][i]
    g.lineWidth = i === 4 ? 2 : 4
    g.stroke()
  }
  rail(g, w, h, true)
  rail(g, w, h, false)
  for (let i = 0; i < 10; i++) {
    const x = anchor(i, w)
    const bottom = h * 0.845
    const top = bridge(x, w, h) - h * 0.071
    peg(g, x, top, 12, i)
    peg(g, x, bottom, 8, i)
    g.fillStyle = '#f9db92'
    g.fillRect(x - 1, top + 7, 2, bridge(x, w, h) - top - 6)
    g.fillRect(x - 1, h * 0.805, 2, bottom - h * 0.805 - 5)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#ffeace'
    g.font = '650 ' + Math.min(32, h * 0.041) + 'px "DM Sans Variable",sans-serif'
    g.fillText(note(p.tuning[i]), x, h * 0.932)
    if (i < 9) oval(g, x + (w * 0.85) / 18, h * 0.93, 2.2, '#c38f4f')
  }
  for (const x of [30, w - 30]) for (const y of [31, h - 31]) peg(g, x, y, 6, 0)
  g.restore()
}

// Separate the static, high-resolution soundboard from the vibrating strings.
export function makeSurface(
  host: HTMLElement,
  get: () => Project,
  onPluck: (key: number, pick: number, velocity: number) => void,
) {
  const back = host.querySelector<HTMLCanvasElement>('#board')!
  const front = host.querySelector<HTMLCanvasElement>('#silk')!
  const g = front.getContext('2d')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pulses = Array.from(letters, () => ({ start: -9999, pick: 0.5, force: 0 }))
  let w = 960,
    h = 486,
    raf = 0,
    hover = -1
  const touches = new Map<number, { x: number; t: number; key: number }>()
  function draw(now = performance.now()) {
    const p = get()
    g.clearRect(0, 0, w, h)
    let moving = false
    for (let i = 0; i < 10; i++) {
      const x = anchor(i, w)
      const top = bridge(x, w, h) - 4,
        bottom = h * 0.807 - 4
      const pulse = pulses[i],
        t = Math.max(0, now - pulse.start) * 0.001
      const glow = t < 1.6 ? Math.exp(-4.3 * t) * pulse.force : 0
      const width = (p.material === 'Steel' ? 2 : 2.8) * (1.12 - (0.34 * i) / 10) * Math.max(1, w / 890)
      if (glow > 0.012) moving = true
      if (hover === i || glow > 0.012) {
        const wash = fade(g, x - 36, 0, 72, 0, ['#ffe59300', '#ffefbc96', '#ffe59300'])
        g.globalAlpha = limit(glow * 1.35 + (hover === i ? 0.36 : 0))
        g.fillStyle = wash
        g.fillRect(x - 36, top, 72, bottom - top)
        g.globalAlpha = 1
      }
      const line = new Path2D()
      if (glow > 0.012 && !reduced.matches) {
        // Visible slow motion of the first five modes, excited at the pick point.
        const phase = t * (5.2 + Math.log2(frequency(p.tuning[i]) / 110) * 1.6) * tau
        for (let k = 0; k <= 54; k++) {
          const v = k / 54
          let offset = 0
          for (let q = 1; q <= 5; q++)
            offset +=
              (Math.sin(Math.PI * q * pulse.pick) *
                Math.sin(Math.PI * q * v) *
                Math.cos(phase * q) *
                Math.exp(-t * 1.3 * q)) /
              (q * q)
          line.lineTo(x + glow * 21 * offset, top + (bottom - top) * v)
        }
      } else {
        line.moveTo(x, top)
        line.lineTo(x, bottom)
      }
      g.save()
      g.translate(3.2, 2.4)
      g.strokeStyle = '#32170766'
      g.lineWidth = width * 1.35
      g.stroke(line)
      g.restore()
      g.lineWidth = width + 1.35
      g.strokeStyle = '#49210fad'
      g.stroke(line)
      const bright = p.material === 'Steel' ? '#dceeff' : p.material === 'Gut' ? '#ffcd85' : '#ffedd2'
      g.strokeStyle = fade(g, 0, top, 0, bottom - top, [bright, '#ffffff', bright, '#fffae7', bright])
      g.lineWidth = width
      g.stroke(line)
      if (glow > 0.012) {
        const y = top + (bottom - top) * pulse.pick
        g.save()
        g.globalCompositeOperation = 'lighter'
        g.globalAlpha = glow
        star(g, x, y, 18, '#fffedb')
        oval(g, x, y, 5, '#fff')
        g.restore()
      }
    }
    if (moving && !raf)
      raf = requestAnimationFrame((t) => {
        raf = 0
        draw(t)
      })
  }
  function refresh() {
    const box = host.getBoundingClientRect()
    if (!box.width || !box.height) return
    const factor = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
    const scale = box.width / 960
    w = 960
    h = box.height / scale
    const px = Math.ceil(box.width * factor),
      py = Math.ceil(box.height * factor)
    for (const canvas of [back, front]) {
      canvas.width = px
      canvas.height = py
      canvas.getContext('2d')!.setTransform(px / w, 0, 0, py / h, 0, 0)
    }
    const b = back.getContext('2d')!
    veneer(b, get())
    decorate(b, get(), w, h)
    draw()
  }
  function pointer(e: PointerEvent) {
    const rect = host.getBoundingClientRect()
    const x = (e.clientX - rect.x) / rect.width
    const y = (e.clientY - rect.y) / rect.height
    const key = limit(Math.round(((x - 0.075) / 0.85) * 9), 0, 9)
    const pick = limit((y - bridge(x, 1, 1)) / (0.807 - bridge(x, 1, 1)), 0.065, 0.935)
    return { x, key, pick }
  }
  front.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    front.setPointerCapture(e.pointerId)
    const { x, key, pick } = pointer(e)
    touches.set(e.pointerId, { x, key, t: e.timeStamp })
    onPluck(key, pick, e.pointerType === 'pen' ? limit(e.pressure + 0.25) : 0.88)
  }
  front.onpointermove = (e) => {
    const { x, key, pick } = pointer(e),
      last = touches.get(e.pointerId)
    if (!last) {
      if (key !== hover) {
        hover = key
        draw()
      }
      return
    }
    if (last.key !== key) {
      const delta = key > last.key ? 1 : -1
      const velocity = limit(
        0.43 + (Math.abs(x - last.x) * 145) / Math.max(1, e.timeStamp - last.t),
        0.43,
        1,
      )
      for (let i = last.key + delta; i !== key + delta; i += delta) onPluck(i, pick, velocity)
      touches.set(e.pointerId, { x, key, t: e.timeStamp })
    }
  }
  front.onlostpointercapture = (e) => {
    touches.delete(e.pointerId)
    hover = -1
    draw()
  }
  front.onpointerleave = () => {
    hover = -1
    draw()
  }
  new ResizeObserver(refresh).observe(host)
  void document.fonts.ready.then(refresh)
  return {
    refresh,
    pluck(key: number, pick: number, force: number) {
      pulses[key] = { start: performance.now(), pick, force }
      if (!raf) draw()
    },
    damp() {
      for (const p of pulses) p.start = -9999
      draw()
    },
  }
}

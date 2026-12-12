import { arrange, beats, frequency, limit, random, type Design, type Project, type Hit } from './model.ts'

const bodyModes = {
  Maple: [178, 312, 561],
  Cherry: [151, 265, 430],
  Walnut: [122, 224, 393],
}
const losses = { Steel: 0.085, Nylon: 0.24, Gut: 0.36 }
export const tail = (p: Design) =>
  0.52 + p.sustain * 0.029 + (p.material === 'Steel' ? 0.48 : p.material === 'Gut' ? -0.16 : 0)

// A delay loop models one round trip along the string. The excitation is
// triangular displacement plus pick noise, with a notch at the pluck point.
// A first-order all-pass supplies fractional delay after the loss filter.
export function voice(p: Design, key: number, pick: number, sr: number) {
  const freq = frequency(p.tuning[key]),
    period = sr / freq
  const loss = losses[p.material],
    delay = period - loss,
    n = Math.floor(delay)
  const a = (1 - delay + n) / (1 + delay - n)
  const loop = new Float32Array(n)
  const loc = limit(pick, 0.06, 0.94)
  const noise = random(512 * key + Math.round(loc * 120))
  let mean = 0
  for (let i = 0; i < n; i++) {
    const t = i / n
    const y = (t < loc ? t / loc : (1 - t) / (1 - loc)) * 2 - 1
    const u = (t + 0.5) % 1
    const z = (u < loc ? u / loc : (1 - u) / (1 - loc)) * 2 - 1
    loop[i] = (y - 0.35 * z) * 0.68 + (noise() - 0.5) * (p.material === 'Steel' ? 0.34 : 0.145)
    mean += loop[i]
  }
  for (let i = 0; i < n; i++) loop[i] -= mean / n
  const duration = tail(p),
    gain = Math.exp(-5.4 / (duration * freq))
  const out = new Float32Array(Math.ceil(sr * (duration + 0.48)))
  let cursor = 0,
    last = 0,
    prevIn = 0,
    prevOut = 0
  const modes = bodyModes[p.wood].map((f, i) => {
    const radius = Math.exp((-Math.PI * (16 + 14 * i)) / sr)
    return {
      x: 0,
      y: 0,
      a: 2 * radius * Math.cos((2 * Math.PI * f) / sr),
      b: radius * radius,
      c: (1 - radius) * Math.sin((2 * Math.PI * f) / sr),
    }
  })
  const mix = p.body * 0.01
  const near = Math.floor(sr * 0.083),
    far = Math.floor(sr * 0.141)
  const air = p.room * 0.01
  for (let i = 0; i < out.length; i++) {
    const raw = loop[cursor]
    const input = raw * (1 - loss) + last * loss
    const filtered = a * input + prevIn - a * prevOut
    loop[cursor] = filtered * gain
    cursor = (cursor + 1) % n
    prevIn = input
    prevOut = filtered
    last = raw
    let wood = 0
    for (let m = 0; m < 3; m++) {
      const mode = modes[m],
        y = mode.c * raw + mode.a * mode.x - mode.b * mode.y
      mode.y = mode.x
      mode.x = y
      wood += y
    }
    const dry = (raw * (1 - 0.23 * mix) + wood * mix * 2.35) * 0.27
    const room = air * ((i > near ? out[i - near] : 0) * 0.32 + (i > far ? out[i - far] : 0) * 0.26)
    out[i] = (dry * Math.min(1, i / (0.002 * sr)) + room) * Math.min(1, (out.length - i) / (0.064 * sr))
  }
  return out
}

export const pan = (key: number) => (key - 4.5) / 9
export function voiceKey(p: Design, h: Hit) {
  return [p.material, p.wood, p.sustain, p.room, p.body, h.key, p.tuning[h.key], h.pick].join('/')
}
export function eventList(p: Project) {
  return [...p.notes, ...(p.accompany ? arrange(p) : [])].sort((a, b) => a.beat - b.beat)
}
// Fold note tails into the next cycle for sample-aligned looping.
export function bounce(p: Project, sr = 44100) {
  const count = Math.round(((beats * 60) / p.tempo) * sr)
  const left = new Float32Array(count),
    right = new Float32Array(count)
  const cache = new Map<string, Float32Array>()
  for (const h of eventList(p)) {
    const id = voiceKey(p, h)
    let data = cache.get(id)
    if (!data) {
      data = voice(p, h.key, h.pick, sr)
      if (cache.size >= 36) cache.delete(cache.keys().next().value!)
      cache.set(id, data)
    }
    const angle = ((pan(h.key) + 1) * Math.PI) / 4
    const l = Math.cos(angle) * h.velocity,
      r = Math.sin(angle) * h.velocity
    let j = Math.round(((h.beat * 60) / p.tempo) * sr) % count
    for (let i = 0; i < data.length; i++) {
      left[j] += l * data[i]
      right[j] += r * data[i]
      if (++j === count) j = 0
    }
  }
  return { left, right }
}
export function wav(p: Project, sr = 44100) {
  const { left, right } = bounce(p, sr)
  const n = left.length,
    bytes = new ArrayBuffer(44 + n * 4),
    d = new DataView(bytes)
  const tag = (i: number, s: string) => {
    for (let k = 0; k < s.length; k++) d.setUint8(i + k, s.charCodeAt(k))
  }
  const n32 = (i: number, v: number) => d.setUint32(i, v, true)
  const n16 = (i: number, v: number) => d.setUint16(i, v, true)
  tag(0, 'RIFF')
  n32(4, bytes.byteLength - 8)
  tag(8, 'WAVEfmt ')
  n32(16, 16)
  n16(20, 1)
  n16(22, 2)
  n32(24, sr)
  n32(28, sr * 4)
  n16(32, 4)
  n16(34, 16)
  tag(36, 'data')
  n32(40, n * 4)
  let peak = 0.25
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const gain = 30720 / peak
  for (let i = 0; i < n; i++) {
    d.setInt16(44 + 4 * i, Math.round(left[i] * gain), true)
    d.setInt16(46 + 4 * i, Math.round(right[i] * gain), true)
  }
  return bytes
}

export class Instrument {
  ctx: AudioContext | null = null
  master: GainNode | null = null
  private cache = new Map<string, AudioBuffer>()
  private ringing = new Map<AudioBufferSourceNode, GainNode>()
  volume = 0.75
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      const limiter = this.ctx.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.ratio.value = 5
      this.master.connect(limiter).connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }
  level(value: number) {
    this.volume = value
    if (this.master) this.master.gain.setTargetAtTime(value, this.now, 0.015)
  }
  get now() {
    return this.ctx?.currentTime ?? 0
  }
  play(p: Design, h: Hit, when = this.now) {
    const c = this.unlock()
    const id = voiceKey(p, h)
    let buffer = this.cache.get(id)
    if (!buffer) {
      const data = voice(p, h.key, h.pick, c.sampleRate)
      buffer = c.createBuffer(1, data.length, c.sampleRate)
      buffer.copyToChannel(data, 0)
      if (this.cache.size >= 42) this.cache.delete(this.cache.keys().next().value!)
      this.cache.set(id, buffer)
    }
    const source = c.createBufferSource(),
      stereo = c.createStereoPanner(),
      gain = c.createGain()
    source.buffer = buffer
    gain.gain.value = h.velocity
    stereo.pan.value = pan(h.key)
    source.connect(gain).connect(stereo).connect(this.master!)
    source.onended = () => {
      this.ringing.delete(source)
      source.disconnect()
      stereo.disconnect()
      gain.disconnect()
    }
    if (this.ringing.size >= 36) {
      const [old, vol] = this.ringing.entries().next().value!
      vol.gain.setTargetAtTime(0, this.now, 0.01)
      old.stop(this.now + 0.045)
      this.ringing.delete(old)
    }
    this.ringing.set(source, gain)
    source.start(when)
  }
  damp() {
    for (const [source, gain] of this.ringing) {
      gain.gain.setTargetAtTime(0, this.now, 0.009)
      source.stop(this.now + 0.055)
    }
    this.ringing.clear()
  }
}

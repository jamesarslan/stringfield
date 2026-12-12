export const letters = 'QWERTYUIOP'
export const beats = 16
export const pitches = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export const note = (n: number) => pitches[n % 12] + (Math.floor(n / 12) - 1)
export const frequency = (n: number) => 440 * 2 ** ((n - 69) / 12)
export const limit = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(v, hi))
export const scales = {
  'Major pentatonic': [0, 2, 4, 7, 9],
  'Minor pentatonic': [0, 3, 5, 7, 10],
  Major: [0, 2, 4, 5, 7, 9, 11],
  'Natural minor': [0, 2, 3, 5, 7, 8, 10],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  Hirajoshi: [0, 2, 3, 7, 8],
  'Major triads': [0, 4, 7],
  Chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
}
export const woods = ['Maple', 'Cherry', 'Walnut'] as const
export const strings = ['Nylon', 'Steel', 'Gut'] as const
export const styles = ['Ripple', 'Wander', 'Lullaby', 'Shimmer'] as const
export type Scale = keyof typeof scales
export type Hit = { key: number; beat: number; pick: number; velocity: number }
export type Design = {
  wood: (typeof woods)[number]
  material: (typeof strings)[number]
  sustain: number
  body: number
  room: number
  root: number
  scale: Scale
  tuning: number[]
}
export type Project = Design & {
  name: string
  tempo: number
  style: (typeof styles)[number]
  seed: number
  density: number
  accompany: boolean
  snap: boolean
  notes: Hit[]
}
export function tune(root: number, scale: Scale) {
  const pattern = scales[scale]
  return Array.from({ length: 10 }, (_, i) =>
    limit(root + pattern[i % pattern.length] + 12 * Math.floor(i / pattern.length), 36, 96),
  )
}
function preset(
  name: string,
  wood: Project['wood'],
  material: Project['material'],
  root: number,
  scale: Scale,
  style: Project['style'],
  tempo: number,
  seed: number,
  sustain: number,
  body: number,
  room: number,
): Project {
  return {
    name,
    wood,
    material,
    root,
    scale,
    style,
    tempo,
    seed,
    sustain,
    body,
    room,
    density: 64,
    accompany: true,
    snap: true,
    tuning: tune(root, scale),
    notes: [],
  }
}
export const presets = [
  preset('Marigold', 'Maple', 'Nylon', 50, 'Major pentatonic', 'Ripple', 94, 4261, 65, 58, 32),
  preset('Copper rain', 'Cherry', 'Steel', 48, 'Dorian', 'Shimmer', 110, 9932, 82, 33, 49),
  preset('Moonlit lake', 'Walnut', 'Gut', 45, 'Minor pentatonic', 'Lullaby', 72, 5561, 70, 78, 50),
  preset('Glass orchard', 'Maple', 'Steel', 53, 'Hirajoshi', 'Wander', 123, 8672, 57, 38, 61),
  preset('Blue hour', 'Walnut', 'Nylon', 43, 'Mixolydian', 'Ripple', 88, 1034, 76, 53, 35),
  preset('Red clay', 'Cherry', 'Gut', 46, 'Natural minor', 'Wander', 104, 2487, 54, 67, 24),
]
export function random(seed: number) {
  let state = seed | 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return (state >>> 0) / 4294967296
  }
}
export function validProject(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false
  const p = value as Project
  const num = (n: number, min: number, max: number) => Number.isFinite(n) && n >= min && n <= max
  const integer = (n: number, min: number, max: number) => Number.isInteger(n) && num(n, min, max)
  return (
    typeof p.name === 'string' &&
    p.name.length <= 48 &&
    !!p.name.trim() &&
    woods.includes(p.wood) &&
    strings.includes(p.material) &&
    styles.includes(p.style) &&
    typeof p.scale === 'string' &&
    Object.hasOwn(scales, p.scale) &&
    integer(p.root, 36, 59) &&
    Array.isArray(p.tuning) &&
    p.tuning.length === 10 &&
    p.tuning.every((n) => integer(n, 36, 96)) &&
    integer(p.tempo, 48, 156) &&
    integer(p.seed, 0, 999999) &&
    [p.sustain, p.room, p.body, p.density].every((n) => num(n, 0, 100)) &&
    typeof p.accompany === 'boolean' &&
    typeof p.snap === 'boolean' &&
    Array.isArray(p.notes) &&
    p.notes.length <= 512 &&
    p.notes.every(
      (n) =>
        n &&
        integer(n.key, 0, 9) &&
        num(n.pick, 0.05, 0.95) &&
        num(n.beat, 0, beats) &&
        n.beat < beats &&
        num(n.velocity, 0.01, 1),
    )
  )
}

// Choose a harmony for each measure by fitting a small chord vocabulary to
// the recorded line. Reward open intervals, intentional rests and shared tones.
export function arrange(p: Project): Hit[] {
  const dice = random(p.seed),
    tuning = p.tuning
  const line: Hit[] = []
  const modes = {
    Ripple: [0, 1, 2, 1, 3, 2, 1, 2],
    Wander: [0, 2, 1, 3, 2, 1, 2, 3],
    Lullaby: [0, -1, 2, 1, 0, -1, 3, 2],
    Shimmer: [0, 3, 1, 2, 1, 3, 2, 1],
  }
  const pattern = modes[p.style]
  const cost = [0, 5, 2, 0.25, 0.25, 0.4, 4, 0.1, 0.4, 0.25, 2, 4]
  let last = -1,
    previousRoot = 0
  const offset = Math.floor(dice() * 3)
  for (let bar = 0; bar < 4; bar++) {
    const live = p.notes.filter((h) => h.beat >= bar * 4 && h.beat < (bar + 1) * 4)
    const target = [0, [2, 3, 1][offset], [3, 1, 2][offset], 0][bar]
    const candidates = tuning.map((midi, index) => ({ index, midi })).sort((a, b) => a.midi - b.midi)
    const roots = candidates
      .slice(0, 5)
      .map((n, i) => {
        const fit =
          live.reduce((sum, h) => sum + cost[(tuning[h.key] - n.midi + 120) % 12], 0) /
          Math.max(live.length, 1)
        return {
          ...n,
          score: fit + Math.abs(i - target) * 0.39 + (n.index === previousRoot ? 0.32 : 0) + dice() * 0.34,
        }
      })
      .sort((a, b) => a.score - b.score)
    const base = roots[0]
    previousRoot = base.index
    const indices = [base.index]
    for (const delta of [p.style === 'Lullaby' ? 4 : 7, 12, 16 + Math.round(dice() * 3)]) {
      const ranked = candidates
        .filter((n) => !indices.includes(n.index))
        .map((n) => ({
          ...n,
          score:
            Math.abs(n.midi - base.midi - delta) + cost[(n.midi - base.midi + 120) % 12] + dice() * 0.94,
        }))
      indices.push(ranked.sort((a, b) => a.score - b.score)[0].index)
    }
    for (let i = 0; i < 8; i++) {
      const beat = bar * 4 + i * 0.5
      const part = pattern[i]
      if (part < 0 || (i % 4 && dice() > 0.15 + p.density * 0.011)) continue
      if (live.some((h) => Math.abs(h.beat - beat) < 0.2)) continue
      let key = indices[part]
      if (last === key && part !== 0) key = indices[1 + (part % 3)]
      const pick = 0.18 + 0.085 * Math.round(dice() * 3)
      line.push({
        key,
        beat: beat + (i % 2 ? 0.018 : 0),
        pick,
        velocity: limit((i % 4 === 0 ? 0.81 : 0.59) + dice() * 0.12),
      })
      if (p.style === 'Shimmer' && i % 2 === 0 && dice() < p.density / 115)
        line.push({ key: indices[3], beat: beat + 0.25, pick: 0.29, velocity: 0.43 })
      last = key
    }
  }
  return line
}

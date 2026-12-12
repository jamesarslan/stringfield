import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beats, frequency, note, tune, presets, arrange, validProject, scales } from '../src/model.ts'
import { pan, voice, wav, eventList, bounce } from '../src/sound.ts'

const base = presets[0]
const rms = (a) => Math.sqrt(a.reduce((sum, n) => sum + n * n, 0) / a.length)
test('Every tuning fits the ten-string range, and A4 is the reference', () => {
  assert.equal(note(69), 'A4')
  assert.equal(frequency(69), 440)
  for (const name of Object.keys(scales))
    for (let root = 36; root <= 59; root++) {
      const t = tune(root, name)
      assert.equal(t.length, 10)
      assert.equal(t[0], root)
      assert(t.every((n, i) => n <= 96 && (!i || n > t[i - 1])))
    }
})
test('Studio files validate notes, pitches, control limits and structure', () => {
  for (const p of presets) assert(validProject(JSON.parse(JSON.stringify(p))))
  for (const changes of [
    { scale: '__proto__' },
    { tuning: [45] },
    { seed: -1 },
    { tempo: 0 },
    { density: Infinity },
    { notes: [{}] },
    { notes: Array(513).fill({ key: 1, beat: 0, velocity: 0.9, pick: 0.3 }) },
  ]) {
    assert.equal(validProject({ ...base, ...changes }), false)
  }
})
test('Arrangement follows the melody and is deterministic for each seed', () => {
  const line = arrange(base)
  assert.deepEqual(line, arrange(base))
  assert.notDeepEqual(line, arrange({ ...base, seed: base.seed + 1 }))
  const notes = [{ key: 5, beat: 0, velocity: 0.8, pick: 0.4 }]
  assert(arrange({ ...base, notes }).every((n) => n.beat >= 0.2 && n.beat < beats))
  assert.deepEqual(eventList({ ...base, notes, accompany: false }), notes)
  for (const p of presets)
    assert(arrange(p).every((n) => Number.isFinite(n.beat) && n.key >= 0 && n.key < 10))
})
test('Delay-loop fundamental tracks tuning, with stable, finite decay', () => {
  for (const p of presets) {
    const sr = 44100,
      x = voice(p, 1, 0.31, sr)
    assert(x.every(Number.isFinite))
    const f = frequency(p.tuning[1]),
      expected = Math.round((18 * sr) / f)
    let min = Infinity,
      lag
    for (let k = expected - 16; k <= expected + 16; k++) {
      let error = 0
      for (let j = 1200; j < 3200; j++) error += (x[j] - x[j + k]) ** 2
      if (error < min) {
        min = error
        lag = k
      }
    }
    assert(Math.abs((18 * sr) / lag / f - 1) < 0.003)
    assert(rms(x.slice(900, 1400)) > 0.02)
    assert(rms(x.slice(-3000)) < 0.005)
  }
})
test('Materials, board, pick position and room affect the signal', () => {
  const x = voice(base, 3, 0.12, 24000)
  const alt = [{ material: 'Steel' }, { wood: 'Cherry' }, { room: 0 }, { sustain: 30 }, { body: 97 }]
  for (const change of alt) assert.notDeepEqual(x, voice({ ...base, ...change }, 3, 0.12, 24000))
  assert.notDeepEqual(x, voice(base, 3, 0.5, 24000))
})
test('Stereo loop wraps the last note into its first sample region', () => {
  const p = { ...base, accompany: false, notes: [{ key: 0, beat: 15.9, velocity: 0.85, pick: 0.41 }] }
  const { left, right } = bounce(p, 22050)
  assert(rms(left.slice(1, 600)) > 0.005)
  assert(rms(left) > rms(right))
  assert(pan(0) < 0 && pan(9) > 0)
})
test('WAV has exact beat duration, stereo PCM, and signal without clipping', () => {
  const bytes = wav(base)
  const view = new DataView(bytes),
    size = Math.round(((16 * 60) / base.tempo) * 44100)
  assert.equal(bytes.byteLength, 44 + size * 4)
  assert.equal(Buffer.from(bytes, 0, 4).toString(), 'RIFF')
  assert.equal(view.getUint16(22, true), 2)
  assert.equal(view.getUint32(24, true), 44100)
  assert.equal(view.getUint16(34, true), 16)
  const signal = new Int16Array(bytes, 44)
  assert(signal.every((n) => Math.abs(n) <= 30720))
  assert(rms(signal) > 100)
})

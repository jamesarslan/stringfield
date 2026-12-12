import './style.css'
import {
  createIcons,
  Play,
  Pause,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  FolderOpen,
  Volume1,
  Volume2,
  VolumeX,
  Download,
  BookOpen,
  SlidersHorizontal,
  Music2,
  AudioLines,
  Dices,
  Undo2,
  Trash2,
  X,
  Save,
  Check,
  Plus,
  Minus,
  RotateCcw,
  ArrowDownToLine,
  Upload,
  ChevronUp,
  Keyboard,
  Hand,
  Waves,
} from 'lucide'
import {
  beats,
  letters,
  tune,
  note,
  presets,
  pitches,
  scales,
  woods,
  strings,
  styles,
  limit,
  arrange,
  validProject,
  type Project,
  type Scale,
  type Hit,
} from './model.ts'
import { Instrument, eventList, wav } from './sound.ts'
import { makeSurface } from './surface.ts'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const icons = () =>
  createIcons({
    icons: {
      Play,
      Pause,
      ChevronDown,
      ChevronRight,
      ChevronLeft,
      FolderOpen,
      Volume1,
      Volume2,
      VolumeX,
      Download,
      BookOpen,
      SlidersHorizontal,
      Music2,
      AudioLines,
      Dices,
      Undo2,
      Trash2,
      X,
      Save,
      Check,
      Plus,
      Minus,
      RotateCcw,
      ArrowDownToLine,
      Upload,
      ChevronUp,
      Keyboard,
      Hand,
      Waves,
    },
  })
const icon = (name: string) => `<i data-lucide="${name}" aria-hidden="true"></i>`
const button = (id: string, label: string, name: string, text = '') =>
  `<button class="tool" id="${id}" title="${label}" aria-label="${label}">${icon(name)}${text && '<span>' + text + '</span>'}</button>`
const esc = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const key = 'stringfield:1:'
function read(id: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key + id) || 'null')
  } catch {
    return null
  }
}
let failed = false
function store(id: string, value: unknown) {
  try {
    localStorage.setItem(key + id, JSON.stringify(value))
    return true
  } catch {
    if (!failed) toast('Local storage unavailable. Export a project file to keep your work.')
    failed = true
    return false
  }
}
const old = read('active')
let p: Project = validProject(old) ? old : structuredClone(presets[0])
const saved = read('library')
const library: Project[] = Array.isArray(saved) ? saved.filter(validProject) : []
const audio = new Instrument()
const auto = () => store('active', p)
let tab = 0
let frame = 0
let playing = false,
  recording = false,
  origin = 0,
  position = 0,
  horizon = 0,
  recordEnd = 0
let loop = eventList(p)
let previous: Hit[][] = []
const lights: { when: number; h: Hit }[] = []
let notice = 0
function toast(message: string) {
  $('notice').textContent = message
  $('notice').hidden = false
  clearTimeout(notice)
  notice = window.setTimeout(() => ($('notice').hidden = true), 3100)
}
$('root').innerHTML = `
<header><div class="shell head">
 <div class="brand"><img src="./mark.svg" alt="" width="44" height="44">Stringfield</div>
 <div class="head-tools">
 <div class="sound">${button('mute', 'Mute audio', 'volume-2')}<input type="range" min="0" max="100" value="75" id="volume" aria-label="Volume"></div>
 ${button('guide', 'Playing guide', 'book-open', 'Guide')}
 ${button('library', 'Saved instruments', 'folder-open', 'Library')}
 <button class="primary" id="export" title="Export four-bar loop as WAV">${icon('download')}<span>Export <b>WAV</b></span></button>
 </div>
</div></header>
<main class="shell">
<div class="studio">
<section class="mainstage" aria-label="Playable zither">
 <div class="topline">
  <div class="namebox"><div class="eyebrow"><span class="dot"></span> Ten-string zither</div>
  <h1><button id="preset" aria-label="Choose an instrument"><span id="name"></span>${icon('chevron-down')}</button></h1></div>
  <div class="head-tools">
   <button id="scale"></button>
   <div class="switcher">${button('prev', 'Previous instrument', 'chevron-left')}${button('next', 'Next instrument', 'chevron-right')}</div>
   ${button('save', 'Save instrument', 'save', 'Save')}
  </div>
 </div>
 <div id="instrument">
  <canvas id="board" aria-hidden="true"></canvas>
  <canvas id="silk" aria-label="Drag across to strum. Pluck closer to the bridge for a brighter tone." role="img"></canvas>
 </div>
 <div class="keybed">${Array.from(letters, (name, i) => `<button id="key${i}" aria-keyshortcuts="${name}">${name}</button>`).join('')}</div>
 <div class="instruction">${icon('hand')}<span>Drag across the strings or play <strong>Q – P</strong></span><i></i><button id="damp">${icon('waves')} Damp <kbd>Space</kbd></button></div>
</section>
<aside aria-label="Workbench">
 <div class="tabs">${['Build', 'Tune', 'Compose'].map((t, i) => `<button id="tab${i}" aria-pressed="false">${icon(['sliders-horizontal', 'music-2', 'audio-lines'][i])}${t}</button>`).join('')}</div>
 <div id="controls"></div>
</aside>
</div>
<section class="transport" aria-label="Loop recorder">
 <div class="transport-keys">
  <div class="eyebrow"><span id="lamp"></span><span id="state">Loop ready</span></div>
  <div class="buttons">
   <button id="play" aria-label="Play loop" title="Play loop (Enter)">${icon('play')}</button>
   <button id="record" aria-label="Record" aria-pressed="false" title="Record one cycle"><span></span></button>
   ${button('back', 'Return to start', 'rotate-ccw')}
  </div>
 </div>
 <div class="roll">
  <div class="rollbar"><span id="bars">01 / 04</span><button id="part"></button><span id="takes">0 played</span>
   ${button('undo', 'Undo last take', 'undo-2')}${button('clear', 'Clear recorded notes', 'trash-2')}
  </div>
  <div class="score"><canvas id="notes" aria-hidden="true"></canvas><i id="cursor"></i>
  <input type="range" min="0" max="15.99" step=".01" id="seek" aria-label="Loop playhead"></div>
 </div>
 <div class="tempo"><label class="eyebrow" for="bpm">Tempo</label><div>${button('slower', 'Slower', 'minus')}<input id="bpm" min="48" max="156" type="number" step="1" inputmode="numeric">${button('faster', 'Faster', 'plus')}</div><small>BPM</small></div>
</section>
<footer><span>STRINGFIELD <b>·</b> INSTRUMENT WORKSHOP</span><a href="https://github.com/jamesarslan/stringfield" target="_blank" rel="noopener">Source on GitHub ↗</a></footer>
</main>
<dialog id="dialog"><div class="window"><div class="dialogtop"><h2 id="heading"></h2>${button('close', 'Close', 'x')}</div><div id="content"></div></div></dialog>
<div id="notice" role="status" hidden></div>
`
const dialog = $<HTMLDialogElement>('dialog')
const surface = makeSurface($('instrument'), () => p, pluck)
const input = (id: string) => $<HTMLInputElement>(id)
const el = (id: string) => $<HTMLButtonElement>(id)
const redrawInput = (e: HTMLInputElement) =>
  e.style.setProperty('--fill', (100 * (+e.value - +e.min)) / (+e.max - +e.min) + '%')
const beatNow = () => (playing ? ((audio.now - origin) * p.tempo) / 60 : position)
const keyTime = Array(10).fill(0)
function showHit(h: Hit) {
  surface.pluck(h.key, h.pick, h.velocity)
  const btn = el('key' + h.key)
  btn.classList.add('on')
  clearTimeout(keyTime[h.key])
  keyTime[h.key] = setTimeout(() => btn.classList.remove('on'), 190)
}
function pluck(key: number, pick = 0.26, velocity = 0.9) {
  const at = Math.round(pick * 24) / 24
  const h = { key, pick: limit(at, 0.06, 0.94), velocity, beat: 0 }
  audio.play(p, h)
  showHit(h)
  if (recording && beatNow() >= recordEnd) finishTake()
  if (recording) {
    const beat = beatNow() % beats
    h.beat = p.snap ? (Math.round(beat * 4) / 4) % beats : beat
    p.notes.push(h)
    score()
    if (p.notes.length >= 512) {
      finishTake()
      toast('The recording holds up to 512 notes.')
    }
  }
}
function score() {
  const canvas = $<HTMLCanvasElement>('notes')
  const c = canvas.getContext('2d')!,
    w = (canvas.width = canvas.clientWidth * 2),
    h = (canvas.height = canvas.clientHeight * 2)
  for (let i = 0; i < 32; i++) {
    c.fillStyle = i % 8 === 0 ? '#99bdd66e' : i % 2 === 0 ? '#99bdd62b' : '#99bdd610'
    c.fillRect((i * w) / 32, 0, i % 8 ? 1 : 2, h)
  }
  function block(n: Hit, color: string) {
    const x = (n.beat * w) / beats,
      y = (9 - n.key) * 0.089 * h + 0.035 * h
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x + 2, y, Math.max(3, Math.min(w / 27, (w / 50) * n.velocity)), Math.max(3, h * 0.071), 2.5)
    c.fill()
  }
  if (p.accompany) for (const h of arrange(p)) block(h, '#f1cb85')
  for (const h of p.notes) block(h, '#8dcdf5')
  $('takes').textContent = p.notes.length + ' played'
  el('clear').disabled = !p.notes.length || recording
  el('undo').disabled = !previous.length || recording
  $('part').innerHTML = '<i></i>' + p.style + (p.accompany ? ' · on' : ' · off')
  $('part').setAttribute('aria-pressed', String(p.accompany))
  $('part').title = 'Toggle accompaniment'
  cursor()
}
function cursor() {
  const beat = beatNow() % beats
  $('cursor').style.left = (beat / beats) * 100 + '%'
  input('seek').value = String(beat)
  $('bars').textContent = '0' + (Math.floor(beat / 4) + 1) + ' / 04'
}
function remember() {
  previous.push([...p.notes])
  if (previous.length > 16) previous.shift()
}
function finishTake() {
  if (!recording) return
  recording = false
  const changed = previous.at(-1)?.length !== p.notes.length
  if (!changed) previous.pop()
  auto()
  loop = eventList(p)
  player()
  toast(changed ? 'Take added to your loop' : 'No notes recorded')
}
function player() {
  $('play').innerHTML = icon(playing ? 'pause' : 'play')
  $('play').setAttribute('aria-label', playing ? 'Pause loop' : 'Play loop')
  $('play').title = playing ? 'Pause loop (Enter)' : 'Play loop (Enter)'
  $('record').setAttribute('aria-pressed', String(recording))
  $('record').title = recording ? 'Finish recording' : 'Record one cycle'
  $('record').setAttribute('aria-label', $('record').title)
  $('state').textContent = recording ? 'Recording' : playing ? 'Playing' : 'Loop ready'
  $('lamp').classList.toggle('rec', recording)
  $('lamp').classList.toggle('play', playing)
  input('bpm').value = String(p.tempo)
  icons()
  score()
}
function schedule() {
  if (!playing) return
  const now = beatNow(),
    through = now + (0.088 * p.tempo) / 60
  if (recording && now >= recordEnd) finishTake()
  if (horizon < now - 0.2) horizon = now
  // Include new downbeat notes in the next cycle even when the audio
  // scheduling window straddles the end of the current overdub.
  if (recording && through > recordEnd) {
    queue(loop, horizon, recordEnd)
    queue(eventList(p), Math.max(horizon, recordEnd), through)
  } else queue(loop, horizon, through)
  horizon = through
}
function queue(events: Hit[], from: number, to: number) {
  for (let bar = Math.floor(from / beats); bar <= Math.floor(to / beats); bar++) {
    for (const h of events) {
      const b = bar * beats + h.beat
      if (b < from || b >= to) continue
      const when = origin + (b * 60) / p.tempo
      audio.play(p, h, when)
      lights.push({ when, h })
    }
  }
}
function animate() {
  while (lights.length && lights[0].when <= audio.now + 0.008) showHit(lights.shift()!.h)
  if (!playing) return
  cursor()
  frame = requestAnimationFrame(animate)
}
function start() {
  audio.unlock()
  if (!playing) {
    origin = audio.now - (position * 60) / p.tempo
    playing = true
    horizon = position
    loop = eventList(p)
    schedule()
    frame = requestAnimationFrame(animate)
  }
  player()
}
function pause(reset = false) {
  finishTake()
  position = reset ? 0 : beatNow() % beats
  playing = false
  cancelAnimationFrame(frame)
  lights.length = 0
  audio.damp()
  surface.damp()
  player()
}
function changeTempo(n: number) {
  const now = beatNow()
  p.tempo = limit(Math.round(n) || 94, 48, 156)
  if (playing) origin = audio.now - (now * 60) / p.tempo
  input('bpm').value = String(p.tempo)
  auto()
}
function toggle() {
  if (playing) pause()
  else start()
}
setInterval(schedule, 26)
$('play').onclick = toggle
$('record').onclick = () => {
  if (recording) {
    finishTake()
    return
  }
  if (p.notes.length >= 512) {
    toast('Clear a take before recording more.')
    return
  }
  const takeStart = beatNow()
  if (!playing) start()
  remember()
  recording = true
  recordEnd = takeStart + beats
  player()
  toast('Recording one loop. Pluck the strings.')
}
$('back').onclick = () => pause(true)
$('undo').onclick = () => {
  p.notes = previous.pop() ?? []
  updateLoop()
}
$('clear').onclick = () => {
  remember()
  p.notes = []
  updateLoop()
  toast('Recorded notes cleared. Undo to bring them back.')
}
$('part').onclick = () => {
  p.accompany = !p.accompany
  updateLoop()
  controls()
}
input('seek').oninput = (e) => {
  const b = Number((e.target as HTMLInputElement).value)
  if (recording) finishTake()
  position = b
  if (playing) {
    audio.damp()
    lights.length = 0
    origin = audio.now - (b * 60) / p.tempo
    horizon = b
  }
  cursor()
}
input('bpm').onchange = () => changeTempo(+input('bpm').value)
$('slower').onclick = () => changeTempo(p.tempo - 1)
$('faster').onclick = () => changeTempo(p.tempo + 1)
new ResizeObserver(score).observe($('notes'))
let lastVolume = 0.75
function volume(n: number) {
  audio.level(n)
  input('volume').value = String(n * 100)
  redrawInput(input('volume'))
  $('mute').innerHTML = icon(n === 0 ? 'volume-x' : n < 0.45 ? 'volume-1' : 'volume-2')
  $('mute').title = n === 0 ? 'Unmute audio' : 'Mute audio'
  $('mute').setAttribute('aria-label', $('mute').title)
  icons()
}
input('volume').oninput = () => volume(+input('volume').value / 100)
$('mute').onclick = () => {
  if (audio.volume) lastVolume = audio.volume
  volume(audio.volume ? 0 : lastVolume)
}
$('damp').onclick = () => {
  audio.damp()
  lights.length = 0
  surface.damp()
}
function updateLoop() {
  loop = eventList(recording ? { ...p, notes: previous.at(-1) ?? [] } : p)
  score()
  auto()
}
function tabs(index: number) {
  tab = index
  controls()
}
function designs() {
  $('name').textContent = p.name
  $('scale').textContent =
    pitches[p.root % 12] +
    ' ' +
    (p.tuning.join() === tune(p.root, p.scale).join() ? p.scale.toLowerCase() : 'custom')
  for (let i = 0; i < 10; i++)
    el('key' + i).setAttribute('aria-label', note(p.tuning[i]) + ' string, ' + letters[i])
  surface.refresh()
  updateLoop()
}
const field = (label: string, body: string) =>
  `<div class="field"><div class="caption">${label}</div>${body}</div>`
const row = (key: 'wood' | 'material' | 'style', values: readonly string[]) =>
  `<div class="choices ${key}">${values.map((v) => `<button aria-pressed="${p[key] === v}" id="${v}">${key === 'wood' ? '<i>' + icon('check') + '</i>' : ''}${v}</button>`).join('')}</div>`
function dial(key: 'sustain' | 'body' | 'room', label: string) {
  return `<div class="dial"><div class="ticks" id="knob${key}" style="--spin:${p[key] * 2.7 - 135}deg"><i></i><input aria-label="${label}" type="range" min="0" max="100" step="1" id="${key}" value="${p[key]}"></div>
 <label for="${key}">${label}</label><output id="out${key}" for="${key}">${p[key]}</output></div>`
}
const options = (values: string[], selected: string) =>
  values.map((v) => `<option ${v === selected ? 'selected' : ''}>${v}</option>`).join('')
function controls() {
  for (let i = 0; i < 3; i++) el('tab' + i).setAttribute('aria-pressed', String(tab === i))
  const panel = $('controls')
  if (tab === 0) {
    panel.innerHTML =
      field('Soundboard', row('wood', woods)) +
      field('String material', row('material', strings)) +
      `<div class="field soundfield"><div class="caption">Acoustics</div><div class="knobs">${dial('sustain', 'Sustain')}${dial('body', 'Resonance')}${dial('room', 'Room')}</div></div>`
    for (const wood of woods)
      $(wood).onclick = () => {
        p.wood = wood
        designs()
        controls()
        pluck(2)
      }
    for (const material of strings)
      $(material).onclick = () => {
        p.material = material
        designs()
        controls()
        pluck(3)
      }
    for (const k of ['body', 'room', 'sustain'] as const) {
      const elt = input(k)
      elt.onpointerdown = (e) => {
        e.preventDefault()
        elt.setPointerCapture(e.pointerId)
        elt.focus()
        const start = p[k],
          x = e.clientX,
          y = e.clientY
        elt.onpointermove = (move) => {
          if (elt.hasPointerCapture(move.pointerId)) {
            elt.value = String(start + Math.round(0.7 * (move.clientX - x + y - move.clientY)))
            elt.dispatchEvent(new Event('input'))
          }
        }
        elt.onlostpointercapture = () => {
          elt.onpointermove = null
          elt.dispatchEvent(new Event('change'))
        }
      }
      elt.oninput = () => {
        p[k] = +elt.value
        $('knob' + k).style.setProperty('--spin', p[k] * 2.7 - 135 + 'deg')
        $('out' + k).textContent = String(p[k])
        auto()
      }
      elt.onchange = () => {
        if (!playing) pluck(4)
      }
    }
  } else if (tab === 1) {
    panel.innerHTML = `<div class="field"><div class="selects"><label>Root<select id="rootPitch">${options(
      Array.from({ length: 24 }, (_, i) => note(i + 36)),
      note(p.root),
    )}</select></label>
 <label>Scale<select id="tuning">${options(Object.keys(scales), p.scale)}</select></label></div></div>
 <div class="field"><div class="caption">Fine tuning ${button('restore', 'Reset string tuning', 'rotate-ccw')}</div>
 <div class="tuners">${p.tuning
   .map(
     (
       n,
       i,
     ) => `<div><button id="aud${i}" aria-label="Hear ${note(n)}">${letters[i]}<strong>${note(n)}</strong></button>
 <div>${button('up' + i, 'Raise ' + letters[i] + ' one semitone', 'chevron-up')}${button('down' + i, 'Lower ' + letters[i] + ' one semitone', 'chevron-down')}</div></div>`,
   )
   .join('')}</div></div>
 <p class="tip">Tune a string by semitones, or choose a scale to retune all ten. Your loop follows the new pitches.</p>`
    const retune = () => {
      p.tuning = tune(p.root, p.scale)
      designs()
      controls()
      pluck(0)
    }
    $('tuning').onchange = (e) => {
      p.scale = (e.target as HTMLSelectElement).value as Scale
      retune()
    }
    $('rootPitch').onchange = (e) => {
      p.root = 36 + (e.target as HTMLSelectElement).selectedIndex
      retune()
    }
    $('restore').onclick = retune
    p.tuning.forEach((_, i) => {
      $('aud' + i).onclick = () => pluck(i)
      for (const [id, d] of [
        ['up', 1],
        ['down', -1],
      ] as const)
        $(id + i).onclick = () => {
          p.tuning[i] = limit(p.tuning[i] + d, 36, 96)
          designs()
          controls()
          pluck(i)
          $(id + i).focus({ preventScroll: true })
        }
    })
  } else {
    panel.innerHTML = `<div class="field"><div class="caption"><label for="accompany">Accompaniment</label><input id="accompany" type="checkbox" ${p.accompany ? 'checked' : ''}></div>
 ${row('style', styles)}</div>
 <div class="field"><div class="caption"><label for="density">Note density</label><output id="outdensity">${p.density}%</output></div>
 <input id="density" type="range" min="0" max="100" value="${p.density}"></div>
 <div class="field"><label class="caption" for="seed">Pattern seed</label><div class="seed"><input type="number" id="seed" min="0" max="999999" value="${p.seed}">
 <button class="primary" id="dice">${icon('dices')}New phrase</button></div></div>
 <div class="field"><div class="caption"><label for="snap">Snap recording to 1/16</label><input id="snap" type="checkbox" ${p.snap ? 'checked' : ''}></div>
 <p class="tip">The accompaniment fits chords to your notes and leaves space for your melody.</p></div>`
    for (const style of styles)
      $(style).onclick = () => {
        p.style = style
        p.accompany = true
        updateLoop()
        controls()
        start()
      }
    for (const k of ['accompany', 'snap'] as const)
      input(k).onchange = () => {
        p[k] = input(k).checked
        updateLoop()
      }
    const density = input('density')
    redrawInput(density)
    density.oninput = () => {
      p.density = +density.value
      redrawInput(density)
      $('outdensity').textContent = p.density + '%'
      updateLoop()
    }
    input('seed').onchange = () => {
      p.seed = limit(Math.floor(+input('seed').value), 0, 999999)
      input('seed').value = String(p.seed)
      updateLoop()
    }
    $('dice').onclick = () => {
      p.seed = Math.floor(Math.random() * 1000000)
      p.accompany = true
      updateLoop()
      controls()
      start()
    }
  }
  icons()
}
function load(project: Project, preserve = false) {
  pause(true)
  const notes = p.notes
  p = structuredClone(project)
  if (preserve) p.notes = notes
  previous = []
  controls()
  designs()
  player()
  dialog.close()
}
function step(n: number) {
  const i = Math.max(
    0,
    presets.findIndex((v) => v.name === p.name),
  )
  load(presets[(i + n + presets.length) % presets.length], true)
}
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
$('scale').onclick = () => tabs(1)
for (let i = 0; i < 3; i++) $('tab' + i).onclick = () => tabs(i)
for (let i = 0; i < 10; i++) {
  const btn = el('key' + i)
  btn.onclick = () => pluck(i)
}
window.addEventListener('click', (e) => {
  if (e.detail) (e.target as HTMLElement)?.closest('button')?.blur()
})
window.addEventListener('keydown', (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    dialog.open ||
    (e.target as HTMLElement)?.matches('input:not([type=range]),select,textarea')
  )
    return
  const i = letters.indexOf(e.key.toUpperCase())
  if (i >= 0) {
    e.preventDefault()
    if (!e.repeat) pluck(i, e.shiftKey ? 0.1 : 0.34, e.shiftKey ? 0.98 : 0.78)
  }
  if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement)?.matches('button')) {
    e.preventDefault()
    if (!e.repeat) e.key === ' ' ? $('damp').click() : toggle()
  }
})
function modal(title: string, html: string) {
  $('heading').textContent = title
  $('content').innerHTML = html
  icons()
  if (!dialog.open) dialog.showModal()
}
$('close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
$('preset').onclick = () => {
  modal(
    'Instruments',
    `<p>New sounds keep your recorded notes.</p><div class="list">${presets.map((s, i) => `<button id="pre${i}"><strong>${s.name}</strong><span>${s.wood} · ${s.material} · ${note(s.root)}</span>${icon('chevron-right')}</button>`).join('')}</div>`,
  )
  presets.forEach((s, i) => ($('pre' + i).onclick = () => load(s, true)))
}
$('guide').onclick = () =>
  modal(
    'Playing guide',
    `<h3>${icon('keyboard')} Pluck & sweep</h3><p>Play Q through P, tap with several fingers or drag across the strings. Pluck near either bridge for a crisp attack, or near the middle for a rounder sound. Hold Shift for a bright keyboard pluck.</p>
<h3>${icon('sliders-horizontal')} Build your instrument</h3><p>Change the soundboard and string material, then turn the knobs by dragging up or sideways. You can also use the arrow keys. Resonance brings out the body of the instrument. Room adds reflected sound.</p>
<h3>${icon('music-2')} Write a loop</h3><p>Play starts a four-bar loop. Record adds one pass of live notes. Press it again to finish early. Use Compose to change the pattern, turn off the accompaniment, or disable timing correction. Undo removes your last take.</p>
<p>Space damps the ringing strings. Enter starts or pauses playback when the page has focus. Export creates a stereo WAV. The library stores projects in this browser.</p>`,
  )
function download(blob: Blob, ext: string, name = p.name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = (name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stringfield') + '.' + ext
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
$('save').onclick = () => {
  modal(
    'Save instrument',
    `<p>Keep this tuning, accompaniment and recording in the local library.</p>
 <form id="saveForm"><label for="title">Instrument name</label><input required maxlength="48" id="title" value="${esc(p.name)}">
 <button class="primary" type="submit">${icon('save')}Save to library</button></form>`,
  )
  input('title').select()
  $('saveForm').onsubmit = (e) => {
    e.preventDefault()
    const name = input('title').value.trim()
    if (!name) return
    const next = structuredClone({ ...p, name })
    if (store('library', [next, ...library])) {
      library.unshift(next)
      p.name = name
      designs()
      dialog.close()
      toast('Saved to your library')
    }
  }
}
$('library').onclick = () => {
  modal(
    'Library',
    `<p>Saved in this browser. Download a project file to take it elsewhere.</p>
 <div class="files">${button('file', 'Download current project', 'arrow-down-to-line', 'Download project')}<button id="import">${icon('upload')}Open file</button><input id="upload" type="file" accept=".json" hidden></div>
 <div class="list">${library.map((s, i) => `<div><button id="open${i}"><strong>${esc(s.name)}</strong><span>${s.wood} · ${s.notes.length} notes</span></button>${button('delete' + i, 'Delete ' + esc(s.name), 'trash-2')}</div>`).join('') || '<p>Your saved instruments will appear here.</p>'}</div>
 <button class="primary" id="add">${icon('save')}Save current instrument</button>`,
  )
  $('file').onclick = () => download(new Blob([JSON.stringify(p)], { type: 'application/json' }), 'json')
  $('add').onclick = () => $('save').click()
  $('import').onclick = () => input('upload').click()
  input('upload').onchange = async () => {
    try {
      const file = input('upload').files?.[0]
      if (!file || file.size > 200000) throw Error()
      const data = JSON.parse(await file.text())
      if (!validProject(data)) throw Error()
      load(data)
    } catch {
      modal(
        'Could not open project',
        '<p>Choose an unmodified Stringfield JSON project smaller than 200 KB.</p>',
      )
    }
  }
  library.forEach((s, i) => {
    $('open' + i).onclick = () => load(s)
    $('delete' + i).onclick = () => {
      modal(
        'Delete this instrument?',
        `<p>Remove ${esc(s.name)} from the library?</p><button id="confirm" class="primary">Delete</button>`,
      )
      $('confirm').onclick = () => {
        if (
          store(
            'library',
            library.filter((_, k) => k !== i),
          )
        )
          library.splice(i, 1)
        $('library').click()
      }
    }
  })
}
async function renderAudio(project: Project) {
  let worker: Worker | undefined
  try {
    worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module' })
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      worker!.onmessage = (e) => resolve(e.data)
      worker!.onerror = reject
      worker!.postMessage(project)
    })
  } catch {
    // A strict host may disallow workers. The same renderer runs locally.
    return wav(project)
  } finally {
    worker?.terminate()
  }
}
$('export').onclick = async () => {
  pause()
  if (!eventList(p).length) {
    toast('Record a note or enable the accompaniment first.')
    return
  }
  el('export').disabled = true
  toast('Rendering stereo WAV…')
  const project = structuredClone(p)
  try {
    const bytes = await renderAudio(project)
    download(new Blob([bytes], { type: 'audio/wav' }), 'wav', project.name)
    toast('Stereo WAV ready · 44.1 kHz')
  } catch {
    toast('Could not render the loop. Try a shorter recording.')
  } finally {
    el('export').disabled = false
  }
}
window.addEventListener('pagehide', () => {
  pause()
  auto()
})
tabs(0)
designs()
volume(0.75)
player()

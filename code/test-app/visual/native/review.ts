import { Image } from 'bun'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PNG } from 'pngjs'
import { families, schemes } from '../matrix'
import { channelTolerance } from './compare'
import { captureCases, sets, dimensions, maskRules, masksFor } from './config'
import { nativeNotes, notes } from './notes'
import { nativeCases } from './roster'
import { measureDifference, summarizeDifferences } from './sanity'

const destination = process.argv[2]
if (!destination || process.argv.length !== 3) {
  throw Error('Usage: bun run visual:native:review <output-directory>')
}
const output = resolve(destination)
const buildNote = process.env.NATIVE_VISUAL_REVIEW_NOTE
const source = join(import.meta.dirname, '../baselines-native')
const styledCases = Object.keys(families) as (keyof typeof families)[]
const devices = {
  native: ['ios-glass', 'ios-compat', 'android'],
  styled: ['ios', 'android'],
  components: sets.components.configurations,
  wiring: sets.wiring.configurations,
} as const

type SetName = keyof typeof devices
type Scheme = (typeof schemes)[number]
type Metrics = ReturnType<typeof summarizeDifferences>

function escapeText(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function percentage(value: number) {
  if (value > 0 && value < 0.01) return '&lt;0.01%'
  if (value >= 0.995 && value < 1) return '&lt;1.00%'
  return value.toFixed(2) + '%'
}

function sanity(name: string, scheme: Scheme) {
  function load(config: (typeof devices.native)[number]) {
    const path = join(source, 'native', config, `${name}-${scheme}.png`)
    const image = PNG.sync.read(readFileSync(path))
    const { width, height } = dimensions[config]
    if (image.width !== width || image.height !== height) {
      throw Error(`Unexpected dimensions for ${path}`)
    }
    return image
  }
  const glass = load('ios-glass')
  return {
    compat: measureDifference(
      glass,
      load('ios-compat'),
      masksFor('ios-glass', name),
      masksFor('ios-compat', name)
    ),
    android: measureDifference(
      glass,
      load('android'),
      masksFor('ios-glass', name),
      masksFor('android', name)
    ),
  }
}

function headings(set: SetName) {
  const cells = devices[set].flatMap((config) =>
    schemes.map((scheme) => `<th scope="col">${config} <span>${scheme}</span></th>`)
  )
  return `<thead><tr><th scope="col">${set === 'native' ? 'Control / state' : 'Family'}</th>
    ${cells.join('')}
    ${set === 'native' ? '<th scope="col" class="measure">Glass vs compat</th><th scope="col" class="measure">iOS vs Android</th>' : ''}
  </tr></thead>`
}

function metricCell(result: Metrics, target: 'compat' | 'android') {
  const values = schemes.map((scheme) => {
    const value = result[scheme][target].percent
    const warn = target === 'compat' && value < 1
    return `<div class="${warn ? 'low' : ''}">${scheme} <b>${percentage(value)}</b></div>`
  })
  return `<td class="measure"><strong>${percentage(result.average[target].percent)}</strong>mean${values.join('')}</td>`
}

async function screenshotRow(
  set: SetName,
  name: string,
  note?: string,
  result?: Metrics
) {
  const issue = note?.startsWith('Issue: ')
  const low = result?.belowOnePercent
  const images = await Promise.all(
    devices[set].flatMap((config) =>
      schemes.map(async (scheme) => {
        if (
          set === 'wiring' &&
          !captureCases.some(
            (shot) =>
              shot.set === set &&
              shot.config === config &&
              shot.name === name &&
              shot.scheme === scheme
          )
        )
          return '<td>Android only</td>'
        const path = join(source, set, config, `${name}-${scheme}.png`)
        const preview = new Image(path).resize(420).jpeg({ quality: 88 })
        const uri = await preview.dataurl()
        return `<td><button type="button" class="zoom">
          <img src="${uri}" alt="${name}, ${config} ${scheme}" width="${preview.width}" height="${preview.height}" loading="lazy">
        </button></td>`
      })
    )
  )
  return `<tr id="${set}-${name}" class="${issue ? 'issue' : ''} ${low ? 'flagged' : ''}">
    <th scope="row"><a href="#${set}-${name}">${name}</a>
      ${issue ? '<mark>Render issue</mark>' : ''}
      ${low ? '<mark class="low">Glass below 1%</mark>' : ''}
      ${note ? `<p>${escapeText(note.replace(/^Issue: /, ''))}</p>` : ''}
    </th>
    ${images.join('')}
    ${result ? metricCell(result, 'compat') + metricCell(result, 'android') : ''}
  </tr>`
}

const nativeRows: string[] = []
const componentRows: string[] = []
for (const name of sets.components.names)
  componentRows.push(await screenshotRow('components', name))
const wiringRows: string[] = []
for (const name of sets.wiring.names) wiringRows.push(await screenshotRow('wiring', name))
const styledRows: string[] = []
const rows: (Metrics & { name: string; note?: string })[] = []
// Process one row at a time to keep the full-resolution PNGs out of the page and
// bound peak memory. Only the thumbnails are encoded as JPEG.
for (const name of nativeCases) {
  const result = summarizeDifferences(sanity(name, 'light'), sanity(name, 'dark'))
  const note = nativeNotes[name]
  rows.push({ name, note, ...result })
  nativeRows.push(await screenshotRow('native', name, note, result))
}
for (const name of styledCases) {
  styledRows.push(await screenshotRow('styled', name, notes[name]))
}

const summary = rows.map((row) => {
  const values = (['compat', 'android'] as const).flatMap((target) =>
    (['light', 'dark', 'average'] as const).map((key) => {
      const value = row[key][target].percent
      return `<td class="${target === 'compat' && value < 1 ? 'low' : ''}">${percentage(value)}</td>`
    })
  )
  return `<tr><th scope="row"><a href="#native-${row.name}">${row.name}</a></th>${values.join('')}</tr>`
})

const maskNotes = maskRules.map(({ configurations, control, mask }) => {
  const scope = [...configurations, control].filter(Boolean).join(' · ')
  return `<p>${scope} — ${mask.width} × ${mask.height} px at (${mask.x}, ${mask.y}). ${escapeText(mask.reason)}</p>`
})
const lowCount = rows.filter((row) => row.belowOnePercent).length
const count = captureCases.length

const page = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ThestralUI · Native visual review</title>
<style>
  :root {
    color-scheme: light dark;
    --paper: light-dark(#fafbfc, #14181f);
    --ink: light-dark(#172234, #edf1fa);
    --muted: light-dark(#526074, #b6c1d3);
    --rule: light-dark(#d7dfe8, #394353);
    --accent: light-dark(#09655a, #85e3d4);
    --warn: light-dark(#804400, #ffcc79);
    --error: light-dark(#ac2a34, #ff9797);
  }
  * { box-sizing: border-box }
  body { margin: auto; max-width: 1900px; color: var(--ink); background: var(--paper); font: 15px/1.45 system-ui, sans-serif }
  header { padding: 1.8rem 1rem 0 }
  h1 { margin: 0 0 .4rem; font-size: clamp(1.7rem, 3vw, 2.5rem); letter-spacing: -.04em; line-height: 1.18 }
  h2 { margin: 1.8rem 1rem .7rem; font-size: 1.3rem; letter-spacing: -.02em }
  p { color: var(--muted); margin: .4rem 0 }
  strong { display: block; color: var(--accent); font-weight: 650 }
  header strong { margin-bottom: .5rem }
  a { color: var(--accent); text-underline-offset: .2em }
  summary, button, select { cursor: pointer }
  nav { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem; margin-top: 1.2rem }
  button, input, select { font: inherit; color: inherit; background: var(--paper); border: 1px solid var(--rule); border-radius: .4rem; padding: .4rem .6rem }
  :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px }
  details { margin: 1rem; font-size: .9rem }
  summary { color: var(--accent); font-weight: 600 }
  table { width: 100%; table-layout: fixed; border-spacing: 0; font-size: .9rem }
  #native table { min-width: 1150px }
  #styled table { min-width: 800px }
  thead th { position: sticky; top: 0; z-index: 1; background: var(--paper); border-top: 1px solid var(--rule) }
  th, td { padding: .8rem .45rem; border-bottom: 1px solid var(--rule) }
  th { font-weight: 650 }
  th:first-child { position: sticky; left: 0; background: var(--paper); width: 13rem; text-align: left; padding-left: 1rem; border-right: 1px solid var(--rule); overflow-wrap: anywhere }
  thead th:first-child { z-index: 2 }
  th span { color: var(--muted); font-weight: 450 }
  section :is(th, td):is(:nth-child(3), :nth-child(5), :nth-child(7)) { border-right: 1px solid var(--rule) }
  tbody tr { scroll-margin-top: 5rem }
  tbody :is(th, td) { vertical-align: top }
  tr:target th { box-shadow: inset 4px 0 var(--accent) }
  th a { color: inherit; text-decoration: none }
  th a:hover { color: var(--accent); text-decoration: underline }
  th p { font-size: .85rem; font-weight: 400; padding-right: .5rem }
  mark { display: block; background: none; color: var(--error); margin-top: .4rem; font-size: .82rem }
  .measure { width: 7.5rem; text-align: center; font-variant-numeric: tabular-nums }
  td.measure { color: var(--muted); font-size: .8rem }
  .measure strong { font-size: 1.15rem; color: var(--ink) }
  .measure div { margin-top: .8rem }
  .measure b { display: block; font-size: .9rem }
  .low { color: var(--warn); font-weight: 650 }
  #summary table { margin-top: .6rem; max-width: 930px; min-width: 660px; font-variant-numeric: tabular-nums }
  #summary :is(td, th) { padding: .35rem .5rem }
  #summary thead { position: sticky; top: 0; z-index: 1 }
  #summary thead th { position: static }
  #summary td { text-align: center }
  #summary td:is(:nth-child(4), :nth-child(7)) { font-weight: 650 }
  .zoom { display: block; width: 100%; margin: auto; max-width: 420px; padding: 0; border: none; outline: 1px solid var(--rule); cursor: zoom-in }
  .zoom:hover { outline: 2px solid var(--accent) }
  img { display: block; width: 100%; height: auto }
  dialog { background: var(--paper); color: inherit; border: none; border-radius: .6rem; padding: .7rem; max-height: 98vh }
  dialog::backdrop { background: #06101dcc }
  dialog figure { margin: 0 }
  dialog img { width: auto; max-width: 100%; max-height: 83vh; margin: auto }
  dialog div { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .6rem; font-size: .85rem }
  body:has(dialog[open]) { overflow: hidden }
  @media (max-width: 650px) { th:first-child { width: 9rem; padding-left: .5rem } }
</style>
<header>
  <strong>ThestralUI · ${nativeRows.length} native states · ${componentRows.length + wiringRows.length} component cases · ${styledRows.length} styled families · ${count} images</strong>
  <h1>Native visual review</h1>
  <p>iPhone 17 on iOS 26.2 with Liquid Glass and compatibility mode · Pixel 6 on Android API 31</p>
  ${buildNote ? `<p>${escapeText(buildNote)}</p>` : ''}
  <p>In ${lowCount} native ${lowCount === 1 ? 'row' : 'rows'}, fewer than 1% of pixels differ between iOS modes in light or dark. Select an image to enlarge it.</p>
  <nav aria-label="Review filters">
    <input type="search" aria-label="Find a control" placeholder="Find a control">
    <select aria-label="Show rows"><option value="">All rows</option><option value="issue">Render issues</option><option value="flagged">Glass below 1%</option></select>
    <output aria-live="polite"></output>
    <a href="#native">Native controls</a><a href="#components">Component controls</a><a href="#wiring">Public control references</a><a href="#styled">Styled</a>
  </nav>
</header>
<details id="summary">
  <summary>Pixel differences by control and state</summary>
  <p>Each mean gives equal weight to light and dark. Select a control to see its captures.</p>
  <table aria-label="Native pixel differences">
    <thead><tr><th>Control / state</th><th colspan="3">Glass vs compat</th><th colspan="3">iOS Glass vs Android</th></tr>
    <tr><th></th>${'<th>Light</th><th>Dark</th><th>Mean</th>'.repeat(2)}</tr></thead>
    <tbody>${summary.join('')}</tbody>
  </table>
</details>
<details>
  <summary>Comparison method and masks</summary>
  <p>Percentages use the original PNGs. A pixel differs when any RGBA channel changes by more than ${channelTolerance}. Each comparison uses the full unmasked iOS Glass grid. Android uses the nearest pixel center at the same relative position. System bars and platform layout differences also contribute.</p>
  <p>Both iOS columns use the same device and OS version. Compatibility mode sets UIDesignRequiresCompatibility to YES. The embedded 420 px JPEGs are for review only.</p>
  ${maskNotes.join('')}
</details>
<section id="native">
  <h2>Native controls</h2>
  <table aria-label="Native control captures">${headings('native')}<tbody>${nativeRows.join('\n')}</tbody></table>
</section>
<section id="components">
  <h2>Component controls</h2>
  <p>Regression comparisons require an exact match for every RGBA channel in the full-size images.</p>
  <table aria-label="Component controls">${headings('components')}<tbody>${componentRows.join('\n')}</tbody></table>
</section>
<section id="wiring">
  <h2>Public control references</h2>
  <p>These are the first standalone OS captures. The comparison checks the measured range of each channel or an exact full-screen match to an approved bare React Native capture.</p>
  <table aria-label="Public control references">${headings('wiring')}<tbody>${wiringRows.join('\n')}</tbody></table>
</section>
<section id="styled">
  <h2>Styled components</h2>
  <table aria-label="Styled component captures">${headings('styled')}<tbody>${styledRows.join('\n')}</tbody></table>
</section>
<dialog aria-labelledby="caption">
  <div>
    <button type="button" aria-label="Previous image">←</button>
    <b id="caption"></b>
    <button type="button" aria-label="Next image">→</button>
    <button type="button">Close</button>
  </div>
  <figure></figure>
</dialog>
<script>
  const search = document.querySelector('input')
  const filter = document.querySelector('select')
  function update() {
    const query = search.value.trim().toLowerCase()
    let count = 0
    for (const row of document.querySelectorAll('section tbody tr')) {
      row.hidden = !row.id.toLowerCase().includes(query) || (filter.value && !row.classList.contains(filter.value))
      if (!row.hidden) count++
    }
    document.querySelector('output').textContent = count + (count === 1 ? ' row' : ' rows')
  }
  document.querySelector('nav').addEventListener('input', update)
  document.querySelector('#summary').addEventListener('click', event => {
    if (event.target.closest('a')) {
      search.value = filter.value = ''
      update()
    }
  })
  update()
  const dialog = document.querySelector('dialog')
  const [prev, next, quit] = dialog.querySelectorAll('button')
  let strip, active
  function show(index) {
    active = (index + strip.length) % strip.length
    const image = strip[active].cloneNode()
    image.loading = 'eager'
    document.querySelector('#caption').textContent = image.alt
    dialog.querySelector('figure').replaceChildren(image)
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('.zoom')
    if (!button) return
    strip = [...button.closest('tr').querySelectorAll('img')]
    show(strip.indexOf(button.querySelector('img')))
    dialog.showModal()
  })
  prev.onclick = () => show(active - 1)
  next.onclick = () => show(active + 1)
  quit.onclick = () => dialog.close()
  dialog.addEventListener('close', () => dialog.querySelector('figure').replaceChildren())
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') prev.click()
    if (event.key === 'ArrowRight') next.click()
  })
</script>
</html>`
mkdirSync(output, { recursive: true })
writeFileSync(join(output, 'index.html'), page)
writeFileSync(
  join(output, 'sanity.json'),
  JSON.stringify({ channelTolerance, rows }, null, 2) + '\n'
)
console.log(
  `Embedded ${count} screenshots. ${lowCount} native rows below 1%. See ${output}`
)

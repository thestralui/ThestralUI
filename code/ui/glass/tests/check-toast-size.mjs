// Pass a settled portrait PNG of NativeToast ("Saved") in dark mode at AX5.
// Measure the actual glyphs, including any overdraw above the top safe inset.
import assert from 'node:assert/strict'
import sharp from 'sharp'

const [file, screenWidth, topInset] = process.argv.slice(2)
assert(
  file && +screenWidth > 0 && +topInset > 0,
  'Expected PNG, width in pt and top inset in pt'
)
const { data, info } = await sharp(file)
  .greyscale()
  .raw()
  .toBuffer({ resolveWithObject: true })
const scale = info.width / Number(screenWidth)
const rows = []
// Ignore the clock, battery and signal icons on either side of the island.
for (let y = 0; y < info.height / 2; y++) {
  const row = data.subarray((y + 0.3) * info.width, (y + 0.7) * info.width)
  if (row.some((v) => v > 120)) rows.push(y / scale)
}
assert(rows.length, 'Missing toast title')
const top = rows[0]
const height = rows.at(-1) + 1 / scale - top
console.log({ top, height, topInset: +topInset })
assert(top >= +topInset, 'The title overlaps the status bar')
assert(top < +topInset + 50, 'Expected a toast at the top of the screen')
// An AX5 footnote has a single line of ink. Reject clipping, wrapping this
// five-letter word, or shrinking it back to the default text size.
assert(height >= 24 && height <= 54, 'Expected one accessible line of text')

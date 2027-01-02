import { fireEvent, render } from '@testing-library/react-native'
import { normalizeCSSColor } from '@thestralui/core/color/normalize'
import { Dimensions } from 'react-native'
import { AudioPlayer } from 'thestralui/audio-player'
import { Carousel } from 'thestralui/carousel'
import { FilePicker, type PickedAsset } from 'thestralui/file-picker'
import { MediaPicker } from 'thestralui/media-picker'
import { defaultConfig } from 'thestralui/presets/v6'
import { QRCode } from 'thestralui/qr-code'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { VideoPlayer } from 'thestralui/video-player'
import { expect, test, vi } from 'vitest'
import { paintedStyle } from './nativePaint'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
}))

const config = createThestralUI(defaultConfig)
const receipt: PickedAsset = {
  source: 'device',
  id: 'receipt',
  uri: 'file:///receipt.pdf',
  name: 'January.pdf',
  kind: 'file',
  mimeType: 'application/pdf',
  bytes: 1532,
}
const clip: PickedAsset = {
  ...receipt,
  id: 'clip',
  uri: 'file:///beach.mp4',
  name: 'Beach.mp4',
  kind: 'video',
  mimeType: 'video/mp4',
  bytes: null,
  durationMs: 93000,
}

test('enlarged file rows keep the full name before the size', () => {
  const window = { ...Dimensions.get('window'), width: 320, fontScale: 2 }
  const dimensions = vi.spyOn(Dimensions, 'get').mockReturnValue(window)
  try {
    const page = render(
      <ThestralUIProvider config={config}>
        <FilePicker label="Receipts" locale="en-US" defaultValue={[receipt]} />
      </ThestralUIProvider>
    )
    const labels = page.getAllByText(/January\.pdf|1\.5 kB/)
    expect(labels.map((label) => label.children.join(''))).toEqual([
      expect.stringContaining('January.pdf'),
      '1.5 kB',
    ])
  } finally {
    dimensions.mockRestore()
  }
})

test('every media label, status, name, timer and transcript paints light text in dark mode', () => {
  const playback = {
    native: false,
    source: clip.uri,
    engine: () => null,
    locale: 'en-US',
  }
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="dark">
      <QRCode native label="Ticket" value="42" alternative="التذكرة ٤٢" />
      <Carousel
        label="Gallery"
        items={[]}
        getKey={String}
        getLabel={String}
        renderItem={() => null}
        emptyText="No pictures"
      />
      <FilePicker
        native={false}
        locale="en-US"
        label="Receipts"
        accept={['application/pdf']}
        defaultValue={[receipt]}
      />
      <MediaPicker native label="Profile photo" kind="image" />
      <MediaPicker native={false} label="Journal" locale="en-US" defaultValue={[clip]} />
      <AudioPlayer {...playback} testID="audio" label="Chimes" transcript="Four notes" />
      <VideoPlayer {...playback} testID="video" label="Sunrise" transcript="Blue sea" />
    </ThestralUIProvider>
  )
  fireEvent.press(page.getByTestId('audio-transcript'))
  fireEvent.press(page.getByTestId('video-transcript'))

  const hosts = page.UNSAFE_root.findAll((node) => String(node.type) === 'Text')
  const labels = hosts.map((node) =>
    node.children.join('').replace(/[\u2068\u2069]/g, '')
  )
  expect(labels).toEqual(
    expect.arrayContaining([
      'التذكرة ٤٢',
      'No pictures',
      'PDF',
      'January.pdf',
      '1.5 kB',
      'Profile photo',
      'Replace selection',
      'Beach.mp4',
      '01:33',
      'Chimes',
      'Four notes',
      'Sunrise',
      'Blue sea',
    ])
  )
  expect(labels.filter((label) => label.startsWith('00:00 / '))).toHaveLength(2)
  const { dark, dark_level2 } = defaultConfig.themes
  const ink = [dark.color, dark_level2.color, '#fff'].map(normalizeCSSColor)
  for (const [index, node] of hosts.entries()) {
    const { color } = paintedStyle(node.props.style, 'dark')
    expect(typeof color, labels[index]).toBe('string')
    expect(ink, labels[index]).toContain(normalizeCSSColor(color))
  }
})

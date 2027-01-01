import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render, fireEvent, waitFor } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
import { MapGestureFrame } from '@thestralui/ui/components/media/map/map-gesture-frame'
import { PortableMap } from '@thestralui/ui/components/media/map/portable-map'
import {
  mapPoint,
  mapZoom,
  tileWindow,
  validMarker,
} from '@thestralui/ui/components/media/map/map-projection'
import {
  LivePhoto,
  SystemServiceButton,
} from '@thestralui/ui/components/actions/system-service-button/system-services'

test('portable media and services render the supplied accessible alternatives', () => {
  const choose = vi.fn()
  const tree = render(
    <>
      <LivePhoto
        label="Harbour"
        source={{ identifier: 'photo' }}
        poster={<img alt="Harbour at sunset" />}
      />
      <SystemServiceButton
        kind="applePay"
        onPress={vi.fn()}
        fallback={
          <button type="button" onClick={choose}>
            Choose payment
          </button>
        }
      />
    </>
  )
  expect(tree.getByRole('img', { name: 'Harbour at sunset' })).toBeInTheDocument()
  fireEvent.click(tree.getByRole('button', { name: 'Choose payment' }))
  expect(choose).toHaveBeenCalledOnce()
})

test('a keyboard can move and zoom the map while retaining focus', () => {
  const pan = vi.fn(),
    zoom = vi.fn()
  const tree = render(
    <ThestralUIProvider
      config={createThestralUI(getDefaultThestralUIConfig())}
      defaultTheme="light"
    >
      <MapGestureFrame label="Places" pan={pan} zoom={zoom} />
    </ThestralUIProvider>
  )
  const view = tree.getByRole('group', { name: 'Places' })
  view.focus()
  fireEvent.keyDown(view, { key: 'ArrowLeft' })
  fireEvent.keyDown(view, { key: '+' })
  expect(pan).toHaveBeenCalledWith(-64, 0)
  expect(zoom).toHaveBeenCalledWith(1)
  expect(view).toHaveFocus()
})

test('map tiles wrap the date line, clamp to the poles and reject invalid places', () => {
  expect(mapPoint(90, 180, 1)).toEqual(mapPoint(90, -180, 1))
  expect(mapPoint(0, 0, 1)).toEqual({ x: 256, y: 256 })
  expect(mapZoom(30)).toBe(19)
  expect(
    tileWindow(
      -256,
      -256,
      512,
      512,
      1,
      (z, x, y) => `https://tiles.example.org/${z}/${x}/${y}.png`
    ).map((t) => t.uri)
  ).toEqual([
    'https://tiles.example.org/1/1/0.png',
    'https://tiles.example.org/1/0/0.png',
  ])
  expect(validMarker({ id: 'bad', title: 'Bad', latitude: 91, longitude: 0 })).toBe(false)
})

test('a bundled service area fills a wide viewport and constrains pan and zoom to its bounds', async () => {
  const { fitMapCamera } =
    await import('@thestralui/ui/components/media/map/map-projection')
  const image = {
    source: 'area.webp',
    columns: 4,
    rows: 3,
    tileX: 0,
    tileY: 1,
    zoom: 2,
    attribution: [],
  }
  const camera = fitMapCamera({ x: -60, y: 3000, zoom: 1 }, 1440, 200, image)
  expect(camera.zoom).toBe(3)
  expect(camera.x).toBe(720)
  expect(camera.y + 100).toBe(2048)
  expect(camera.raster).toEqual({ left: 0, top: 512, width: 2048, height: 1536 })
  const close = fitMapCamera({ x: 5000, y: 5000, zoom: 8 }, 390, 240, image)
  expect(close.zoom).toBe(5)
  expect(fitMapCamera(close, 390, 240, image)).toEqual(close)
})

test('visible pins group at browse scale and can be opened individually after zooming', async () => {
  const { visibleMapPins } =
    await import('@thestralui/ui/components/media/map/map-projection')
  const camera = { ...mapPoint(19, 72, 13), zoom: 13 }
  const marker = { id: 'a', title: 'A', latitude: 19, longitude: 72 }
  const markers = [
    marker,
    { ...marker, id: 'b', longitude: 72.001 },
    { ...marker, id: 'c', longitude: 90 },
  ]
  expect(visibleMapPins(markers, camera, 400, 300, true).map((pin) => pin.count)).toEqual(
    [2]
  )
  expect(
    visibleMapPins(markers, camera, 400, 300, false).map((pin) => pin.marker.id)
  ).toEqual(['a', 'b'])
})

test('browse map clusters merge diagonal touch bounds and remain distinct from adjacent pins', async () => {
  const { visibleMapPins } =
    await import('@thestralui/ui/components/media/map/map-projection')
  const zoom = 13
  const camera = { ...mapPoint(0, 0, zoom), zoom }
  const units = 360 / (256 * 2 ** zoom)
  const at = (id: string, x: number, y: number) => ({
    id,
    title: id,
    latitude: -y * units,
    longitude: x * units,
  })
  const markers = [at('first', 0, 0), at('next', 34, 34), at('far', 95, 95)]
  expect(visibleMapPins(markers, camera, 400, 300, true).map((pin) => pin.count)).toEqual(
    [2, 1]
  )
  expect(
    visibleMapPins(markers, camera, 400, 300, false).map((pin) => pin.count)
  ).toEqual([1, 1, 1])
})

test('map credits can wrap inside a narrow viewport and retain each provider link', async () => {
  const attribution = [
    { title: 'Street network', url: 'https://streets.example/' },
    { title: 'Regional cartography', url: 'https://maps.example/' },
  ]
  const tree = render(
    <ThestralUIProvider
      config={createThestralUI(getDefaultThestralUIConfig())}
      defaultTheme="light"
    >
      <div style={{ width: 140, fontSize: '200%', direction: 'rtl' }}>
        <PortableMap
          center={{ latitude: 19, longitude: 72 }}
          label="Nearby"
          markers={[]}
          basemap={{
            source: 'streets.png',
            zoom: 12,
            tileX: 0,
            tileY: 0,
            columns: 1,
            rows: 1,
            attribution,
          }}
        />
      </div>
    </ThestralUIProvider>
  )
  const [first, second] = attribution.map(({ title }) =>
    tree.getByRole('link', { name: title })
  )
  expect(first).toHaveAttribute('href', attribution[0].url)
  expect(second).toHaveAttribute('href', attribution[1].url)
  expect(second.parentElement).toBe(first.parentElement)
  const wrap = first.parentElement!
  await waitFor(() => {
    expect(getComputedStyle(wrap).maxWidth).toBe('100%')
    expect(getComputedStyle(wrap).flexWrap).toBe('wrap')
    expect(getComputedStyle(second).maxWidth).toBe('100%')
  })
})

test('the map establishes its own containing block without a page reset', () => {
  const tree = render(
    <ThestralUIProvider config={createThestralUI(getDefaultThestralUIConfig())}>
      <PortableMap
        testID="map"
        label="Places"
        center={{ latitude: 0, longitude: 0 }}
        markers={[]}
      />
    </ThestralUIProvider>
  )
  expect(getComputedStyle(tree.getByTestId('map')).position).toBe('relative')
})

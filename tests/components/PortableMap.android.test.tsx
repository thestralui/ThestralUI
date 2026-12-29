import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { PortalProvider } from 'thestralui/unstyled'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { Map as PortableMap } from '@thestralui/ui/components/actions/button/same-style-button.native'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  BackHandler: { addEventListener: () => ({ remove() {} }) },
}))

import {
  clusterCenter,
  visibleMapPins,
  mapPoint,
} from '@thestralui/ui/components/media/map/map-projection'

vi.mock('@thestralui/web/rendering/vector', () => ({ Svg: 'svg', Path: 'path' }))

test('Android groups only inseparable locations at the zoom limit and keeps every ID', () => {
  const zoom = 15
  const place = { latitude: 19.07, longitude: 72.87 }
  const camera = { ...mapPoint(place.latitude, place.longitude, zoom), zoom }
  const markers = Array.from({ length: 24 }, (_, index) => ({
    ...place,
    id: 'entrance-' + index,
    title: 'Entrance ' + index,
  }))
  const other = { ...markers[0], longitude: 72.875, id: 'nearby' }
  for (const input of [markers, [...markers].reverse()]) {
    const pins = visibleMapPins([...input, other], camera, 360, 268, false, 60)
    expect(pins).toHaveLength(2)
    expect(pins[0]).toMatchObject({
      x: 180,
      y: 134,
      count: 24,
      frame: { left: 150, top: 104, size: 60 },
    })
    expect(pins[0].choices).toEqual(new Set(markers.map((item) => item.id)))
    expect(pins[1].marker).toBe(other)
    expect(pins[1].frame.left).toBeGreaterThanOrEqual(210)
    const zoomable = visibleMapPins(input, camera, 360, 268, true)
    expect(zoomable[0].choices).toBeUndefined()
  }
})

test('Android localizes map counts and opens a labelled choice for every coincident place', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const center = { latitude: 19.07, longitude: 72.87 }
  const markers = [
    { ...center, id: 'one', title: 'الأول' },
    { ...center, id: 'two', title: 'الثاني' },
  ]
  const select = vi.fn()
  const number = (value: number) => new Intl.NumberFormat('ar-u-nu-arab').format(value)
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <PortableMap
            label="الخريطة"
            labels={{
              zoomIn: 'تكبير',
              zoomOut: 'تصغير',
              count: number,
              cluster: (n) => 'تكبير ' + number(n),
              cancel: 'إلغاء',
            }}
            zoom={18}
            testID="map"
            center={center}
            markers={markers}
            onSelect={select}
          />
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'map' && n.props.onLayout
    )[0]
    await act(async () => {
      viewport.props.onLayout({ nativeEvent: { layout: { width: 360, height: 260 } } })
    })
    const action = (id: string) =>
      tree.root.findAll(
        (n) => n.props.testID === id && typeof n.props.onPress === 'function'
      )[0]
    const cluster = () => action('map-cluster-one')
    expect(cluster().props['aria-label']).toBe('تكبير ٢')
    expect(cluster().findAll((n) => n.props.children === '٢').length).toBeGreaterThan(0)
    await act(async () => cluster().props.onPress())
    expect(cluster().props['aria-label']).toBe('الخريطة (٢)')
    expect(cluster().props['aria-haspopup']).toBe('dialog')
    let previousPress: (() => void) | undefined
    for (const choice of ['cancel', 'place-one', 'place-two']) {
      await act(async () => cluster().props.onPress())
      const pressFromClosedDialog = previousPress
      await act(async () => pressFromClosedDialog?.())
      for (const caption of ['الأول', 'الثاني', 'إلغاء'])
        expect(
          tree.root.findAll((n) => n.props.children === caption).length
        ).toBeGreaterThan(0)
      const press = action('map-' + choice).props.onPress
      await act(async () => {
        press()
        press()
      })
      expect(action('map-cancel')).toBeUndefined()
      previousPress = press
    }
    expect(select.mock.calls).toEqual([['one'], ['two']])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android map targets reserve a full Material target without moving the pin tip', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const place = { latitude: 19, longitude: 72 }
  const marker = { ...place, id: 'first', title: 'First' }
  const second = { ...marker, id: 'second', title: 'Second' }
  const map = (cluster: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortableMap
        label="Map"
        testID="viewport"
        tileSource={{
          url: (z, x, y) => `https://tiles.example.org/${z}/${x}/${y}.png`,
          attribution: [{ title: 'Map credits', url: 'https://tiles.example.org/' }],
        }}
        center={place}
        markers={cluster ? [marker, second] : [marker]}
      />
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(map(false))
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'viewport' && n.props.onLayout
    )[0]
    await act(async () => {
      viewport.props.onLayout({ nativeEvent: { layout: { width: 360, height: 260 } } })
    })
    const pin = tree.root.findAll((n) => n.props.testID === 'map-pin-first')[0].props
    expect(pin).toMatchObject({ width: 48, height: 48 })
    expect(pin.left + pin.width / 2).toBe(180)
    expect(pin.top + pin.height / 2 + 18).toBe(130)
    const credit = tree.root.findAll((n) => n.props.role === 'link')[0].props
    expect(credit).toMatchObject({ minHeight: 48, minWidth: 48 })
    await act(async () => tree.update(map(true)))
    const cluster = tree.root.findAll((n) => n.props.testID === 'map-cluster-first')[0]
    expect(cluster.props).toMatchObject({ minHeight: 48, minWidth: 48 })
    const face = cluster.findAll((n) => n.props.onLayout && n.props.borderWidth === 2)[0]
    await act(async () => {
      face.props.onLayout({ nativeEvent: { layout: { width: 58.6, height: 54.5 } } })
    })
    const enlarged = tree.root.findAll((n) => n.props.testID === 'map-cluster-first')[0]
      .props
    expect(enlarged).toMatchObject({ minWidth: 59, minHeight: 59 })
    expect(enlarged.left + enlarged.minWidth / 2).toBe(180)
    const zoom = 13
    const camera = { ...mapPoint(place.latitude, place.longitude, zoom), zoom }
    const adjacent = {
      ...second,
      longitude: place.longitude + (46 * 360) / (256 * 2 ** zoom),
    }
    expect(visibleMapPins([marker, adjacent], camera, 360, 260, true)).toHaveLength(1)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android enlarged clusters stay inside the viewport and merge across a clamped edge', () => {
  const zoom = 13
  const camera = { ...mapPoint(0, 0, zoom), zoom }
  const point = (x: number, id: string) => ({
    id,
    title: id,
    latitude: 0,
    longitude: ((x - 180) * 360) / (256 * 2 ** zoom),
  })
  const markers = [point(5, 'a'), point(5, 'b'), point(80, 'c')]
  expect(visibleMapPins(markers, camera, 360, 260, true, 48)).toHaveLength(2)
  expect(visibleMapPins(markers, camera, 360, 260, true, 60).map((n) => n.count)).toEqual(
    [3]
  )
  expect(clusterCenter(5, 360, 60)).toBe(30)
  expect(clusterCenter(249, 260, 60)).toBe(230)
})

// A 360 × 260 viewport, zoom 13, centered at the origin.
function markerAt(id: string, x: number, y: number) {
  const world = 256 * 2 ** 13
  return {
    id,
    title: id,
    latitude: (Math.atan(Math.sinh(((130 - y) * 2 * Math.PI) / world)) * 180) / Math.PI,
    longitude: ((x - 180) * 360) / world,
  }
}

test('Android edge pins keep a full action and an anchored glyph across resizes', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const select = vi.fn()
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortableMap
          label="Map"
          testID="viewport"
          center={{ latitude: 0, longitude: 0 }}
          markers={[markerAt('north', 20, 38.6), markerAt('south', 340, 257)]}
          onSelect={select}
        />
      </ThestralUIProvider>
    )
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'viewport' && n.props.onLayout
    )[0]
    const resize = (width: number) =>
      act(async () => {
        viewport.props.onLayout({ nativeEvent: { layout: { width, height: 260 } } })
      })
    await resize(360)
    const pins = (id: string) =>
      tree.root.findAll((n) => n.props.testID === 'map-pin-' + id)
    const north = pins('north')[0].props
    const south = pins('south')[0].props
    expect(north).toMatchObject({ left: 0, top: 0, width: 48, height: 48 })
    expect(south).toMatchObject({ left: 312, top: 212, width: 48, height: 48 })
    for (const [pin, x, y] of [
      [north, 20, 38.6],
      [south, 340, 257],
    ] as const) {
      const glyph = pin.children.props
      expect(pin.left + glyph.style.left + glyph.width / 2).toBeCloseTo(x)
      expect(pin.top + glyph.style.top + glyph.height).toBeCloseTo(y)
    }
    north.onPress()
    expect(select).toHaveBeenCalledWith('north')
    await resize(300)
    expect(pins('north')).toHaveLength(0)
    expect(pins('south')).toHaveLength(0)
    await resize(480)
    expect(pins('north')[0].props.left).toBeCloseTo(56)
    expect(pins('south')[0].props.left).toBeCloseTo(376)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android groups collisions caused by moving a single target in from the edge', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  const pins = [
    markerAt('a', 116, 74.5),
    markerAt('b', 116, 74.5),
    markerAt('c', 70, 38.6),
  ]
  const grouped = visibleMapPins(pins, camera, 360, 260, true, 59)
  expect(grouped.map((pin) => pin.count)).toEqual([3])
  // Zoom still uses the true geographic centroid of the members.
  expect(grouped[0].x).toBeCloseTo((116 + 116 + 70) / 3)
  expect(grouped[0].y).toBeCloseTo((74.5 + 74.5 + 38.6) / 3)
  const west = markerAt('west', 2, 90)
  const east = markerAt('east', 65, 90)
  for (const pair of [
    [west, east],
    [east, west],
  ]) {
    expect(visibleMapPins(pair, camera, 360, 260, true).map((pin) => pin.count)).toEqual([
      2,
    ])
    expect(visibleMapPins(pair, camera, 360, 260, false)).toHaveLength(2)
  }
})

test('Android offline zoom actions reflect raster limits after rapid taps and a resize', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortableMap
          testID="viewport"
          label="Map"
          labels={{ zoomIn: 'Closer', zoomOut: 'Wider' }}
          center={{ latitude: 0, longitude: 0 }}
          markers={[]}
          basemap={{
            source: 'area.webp',
            zoom: 12,
            tileX: 2046,
            tileY: 2047,
            columns: 4,
            rows: 3,
            attribution: [],
          }}
        />
      </ThestralUIProvider>
    )
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'viewport' && n.props.onLayout
    )[0]
    const resize = (width: number) =>
      act(async () => {
        viewport.props.onLayout({ nativeEvent: { layout: { width, height: 260 } } })
      })
    const button = (label: string) =>
      tree.root.findAll(
        (n) => n.props['aria-label'] === label && n.props.disabled !== undefined
      )[0].props
    const ink = (label: string) =>
      button(label).children.props.children.props.strokeOpacity
    const tap = (label: string, times: number) =>
      act(async () => {
        const press = button(label).onPress
        for (let i = 0; i < times; i++) press()
      })
    await resize(360)
    expect(button('Wider').disabled).toBe(false)
    await tap('Closer', 2)
    expect(button('Closer').disabled).toBe(true)
    expect(button('Closer').onPress).toBeUndefined()
    expect(ink('Closer')).toBe(0.38)
    expect(ink('Wider')).toBe(1)
    expect(button('Wider').disabled).toBe(false)
    await tap('Wider', 4)
    expect(button('Wider').disabled).toBe(true)
    expect(button('Wider').onPress).toBeUndefined()
    expect(ink('Wider')).toBe(0.38)
    expect(ink('Closer')).toBe(1)
    expect(button('Closer').disabled).toBe(false)
    await tap('Closer', 1)
    expect(button('Wider').disabled).toBe(false)
    await resize(1048)
    expect(button('Wider').disabled).toBe(true)
    expect(button('Wider').onPress).toBeUndefined()
    expect(ink('Wider')).toBe(0.38)
    expect(ink('Closer')).toBe(1)
    await resize(360)
    expect(button('Wider').disabled).toBe(false)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('Android at the zoom limit separates adjacent pins without losing a location', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  const markers = [
    markerAt('a', 226.24, 253.405),
    markerAt('b', 197.841, 232.603),
    markerAt('c', 283.766, 177.9),
    markerAt('d', 295.417, 151.705),
    markerAt('near-zoom', 280.5, 19),
  ]
  for (const input of [markers, [...markers].reverse()]) {
    const pins = visibleMapPins(input, camera, 360, 260, false)
    expect(pins.map((p) => p.marker.id)).toEqual(input.map((p) => p.id))
    for (const pin of pins) {
      const { left, top, size } = pin.frame
      expect(size).toBe(48)
      expect(pin.x).toBeGreaterThanOrEqual(left)
      expect(pin.x).toBeLessThanOrEqual(left + size)
      expect(pin.y).toBeGreaterThanOrEqual(top)
      expect(pin.y).toBeLessThanOrEqual(top + size)
      expect(left).toBeGreaterThanOrEqual(0)
      expect(top).toBeGreaterThanOrEqual(0)
      expect(left + size).toBeLessThanOrEqual(360)
      expect(top + size).toBeLessThanOrEqual(260)
      if (top < 106) expect(left + size).toBeLessThanOrEqual(304)
      for (const other of pins) {
        if (pin === other) continue
        expect(
          Math.max(Math.abs(left - other.frame.left), Math.abs(top - other.frame.top))
        ).toBeGreaterThanOrEqual(48)
      }
    }
  }
})

test('Android keeps zoom actions clear of nearby clusters and marker heads', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  const pins = visibleMapPins(
    [markerAt('a', 336, 56), markerAt('b', 336, 56), markerAt('c', 299, 127)],
    camera,
    360,
    260,
    true
  )
  expect(pins.map((p) => p.count).sort()).toEqual([1, 2])
  for (const { frame } of pins) {
    expect(frame.top >= 106 || frame.left + frame.size <= 304).toBe(true)
  }
  expect(pins.find((p) => p.count === 1)?.frame.tipUp).toBe(true)
})

test('Android includes an occluded neighbour in the cluster beside the zoom controls', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  const pins = visibleMapPins(
    [markerAt('a', 336, 56), markerAt('b', 336, 56), markerAt('c', 334, 54)],
    camera,
    360,
    260,
    true
  )
  expect(pins.map((p) => p.count)).toEqual([3])
  expect(pins[0].frame.left + pins[0].frame.size).toBeLessThanOrEqual(304)
  expect(pins[0].x).toBeCloseTo((336 + 336 + 334) / 3)
})

test('Android keeps east on the right and moves artwork and pins with the finger in RTL', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View direction="rtl">
          <PortableMap
            testID="viewport"
            label="الخريطة"
            center={{ latitude: 0, longitude: 0 }}
            markers={[markerAt('west', 100, 130), markerAt('east', 260, 130)]}
            basemap={{
              source: 'area.webp',
              zoom: 12,
              tileX: 2046,
              tileY: 2047,
              columns: 4,
              rows: 3,
              attribution: [{ title: 'حقوق الخريطة', url: 'https://example.org/' }],
            }}
          />
        </View>
      </ThestralUIProvider>
    )
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'viewport' && n.props.onLayout
    )[0]
    await act(async () => {
      viewport.props.onLayout({ nativeEvent: { layout: { width: 360, height: 260 } } })
    })
    const plane = viewport.findAll(
      (n) => n.props.height === 260 && n.props.overflow === 'hidden'
    )[0]
    expect(plane.props.direction).toBe('ltr')
    expect(plane.findAll((n) => n.props.role === 'link')).toHaveLength(0)
    expect(viewport.findAll((n) => n.props.role === 'link').length).toBeGreaterThan(0)
    const positions = () => {
      const origin = plane.findAll((n) => n.props.src === 'area.webp')[0].props.left
      const pin = (id: string) =>
        plane.findAll((n) => n.props.testID === 'map-pin-' + id)[0].props.left + 24
      return [origin, pin('west'), pin('east')]
    }
    const before = positions()
    expect(before.slice(1)).toEqual([100, 260])
    const surface = plane.findAll((n) => n.props.onPanResponderMove)[0].props
    await act(async () => {
      surface.onPanResponderGrant()
      surface.onPanResponderMove({ nativeEvent: { touches: [{}] } }, { dx: 37, dy: 0 })
    })
    expect(positions()).toEqual(before.map((x) => x + 37))
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a map can name equal counts by a member of each group before and at maximum zoom', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const center = { latitude: 19, longitude: 72 }
  const markers = ['Harbour', 'Hill'].flatMap((title, index) =>
    [0, 1].map((suffix) => ({
      latitude: center.latitude,
      longitude: center.longitude + (index ? 1 : -1) * 0.0004,
      id: title + suffix,
      title: title + ' ' + suffix,
    }))
  )
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PortalProvider shouldAddRootHost>
          <PortableMap
            testID="groups"
            zoom={18}
            label="Places"
            center={center}
            markers={markers}
            labels={{
              zoomIn: 'Plus',
              zoomOut: 'Minus',
              group: (count, place, action) =>
                (action === 'zoom' ? 'Zoom ' : 'Choose ') + count + ' · ' + place.title,
            }}
          />
        </PortalProvider>
      </ThestralUIProvider>
    )
  })
  try {
    const viewport = tree.root.findAll(
      (n) => n.props.testID === 'groups' && n.props.onLayout
    )[0]
    await act(async () => {
      viewport.props.onLayout({ nativeEvent: { layout: { width: 480, height: 260 } } })
    })
    const group = (name: string) =>
      tree.root.findAll(
        (n) => n.props.testID === 'map-cluster-' + name + '0' && n.props.onPress
      )[0]
    for (const name of ['Harbour', 'Hill']) {
      expect(group(name).props['aria-label']).toBe('Zoom 2 · ' + name + ' 0')
    }
    const plus = tree.root.findAll(
      (n) => n.props['aria-label'] === 'Plus' && n.props.onPress
    )[0]
    await act(async () => plus.props.onPress())
    for (const name of ['Harbour', 'Hill']) {
      expect(group(name).props['aria-label']).toBe('Choose 2 · ' + name + ' 0')
      expect(group(name).props['aria-haspopup']).toBe('dialog')
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a lone Android pin stays reachable while panning through the zoom controls', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  for (const group of [false, true]) {
    for (const x of [290, 305, 335, 356]) {
      for (const y of [8, 37, 58, 105, 109]) {
        const marker = markerAt('quiet', x, y)
        const [pin] = visibleMapPins([marker], camera, 360, 260, group)
        expect(pin.marker).toBe(marker)
        expect(pin.x).toBeCloseTo(x)
        expect(pin.y).toBeCloseTo(y)
        const { left, top, size } = pin.frame
        expect(size).toBe(48)
        expect(top >= 106 || left + size <= 304).toBe(true)
      }
    }
  }
})

test('at maximum zoom, shifting a pin away from zoom preserves every adjacent venue', () => {
  const camera = { ...mapPoint(0, 0, 13), zoom: 13 }
  const pins = visibleMapPins(
    [markerAt('west', 280, 40), markerAt('east', 350, 40)],
    camera,
    360,
    260,
    false
  )
  const ids = pins.flatMap((p) => (p.choices ? [...p.choices] : [p.marker.id]))
  expect(ids.sort()).toEqual(['east', 'west'])
  for (const { frame } of pins) {
    expect(frame.top >= 106 || frame.left + frame.size <= 304).toBe(true)
  }
})

test('replacing a second finger without moving the first starts a new pinch span', async () => {
  const { MapGestureFrame } =
    await import('@thestralui/ui/components/media/map/map-gesture-frame.native')
  const zoom = vi.fn()
  const pan = vi.fn()
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config}>
        <MapGestureFrame label="Map" pan={pan} zoom={zoom} />
      </ThestralUIProvider>
    )
  })
  try {
    const surface = tree.root.findAll((n) => n.props.onPanResponderMove)[0].props
    const move = (distance: number) =>
      surface.onPanResponderMove(
        {
          nativeEvent: {
            touches: [
              { pageX: 0, pageY: 0 },
              { pageX: distance, pageY: 0 },
            ],
          },
        },
        { dx: 0, dy: 0 }
      )
    surface.onPanResponderGrant()
    move(120)
    move(128)
    surface.onPanResponderEnd?.()
    move(320)
    expect(zoom).not.toHaveBeenCalled()
    move(150)
    expect(zoom).toHaveBeenCalledExactlyOnceWith(-1)
    expect(pan).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

const origin = { latitude: 19.07, longitude: 72.87 }
const entrances = [
  { ...origin, id: 'east', title: 'East entrance' },
  { ...origin, id: 'west', title: 'West entrance' },
]

async function mountPlaces(height = 260) {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const select = vi.fn()
  const map = (markers = entrances, center = origin, onSelect = select) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <PortalProvider shouldAddRootHost>
        <PortableMap
          label="Places"
          labels={{ zoomIn: 'Closer', zoomOut: 'Wider' }}
          testID="places"
          height={height}
          zoom={19}
          center={center}
          markers={markers}
          onSelect={onSelect}
        />
      </PortalProvider>
    </ThestralUIProvider>
  )
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(map())
  })
  const viewport = tree.root.findAll(
    (n) => n.props.testID === 'places' && n.props.onLayout
  )[0]
  await act(async () =>
    viewport.props.onLayout({ nativeEvent: { layout: { width: 360, height } } })
  )
  const action = (id: string) =>
    tree.root.findAll(
      (n) => n.props.testID === id && typeof n.props.onPress === 'function'
    )[0]
  return { tree, map, select, action }
}

test.each([
  [80, 0, 114],
  [120, 48, 114],
  [120, 96, 114],
  [260, 48, 212],
])(
  'Android map height %i keeps zoom controls clear of %i dp of credits',
  async (height, credits, expected) => {
    const { tree } = await mountPlaces(height)
    try {
      const creditRow = tree.root.findAll(
        (n) => n.props.onLayout && n.props.flexWrap === 'wrap'
      )[0]
      await act(async () => {
        creditRow.props.onLayout({
          nativeEvent: { layout: { width: 360, height: credits } },
        })
      })
      const plane = tree.root.findAll(
        (n) => n.props.direction === 'ltr' && n.props.overflow === 'hidden'
      )[0]
      // Two full 48 dp targets, a 2 dp gap and the same 8 dp inset at each end.
      expect(plane.props.height).toBe(expected)
      const zoom = plane.findAll((n) => n.props.top === 8 && n.props.gap === 2)[0]
      for (const label of ['Closer', 'Wider']) {
        const button = zoom.findAll((n) => n.props['aria-label'] === label)[0]
        expect(button.props).toMatchObject({ width: 48, height: 48 })
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['removed', 'restored', 'regrouped', 'recentered', 'unmounted'])(
  'Android ignores a queued direct map action after its pin is %s',
  async (reason) => {
    const { tree, map, select, action } = await mountPlaces()
    const one = entrances.slice(0, 1)
    try {
      await act(async () => tree.update(map(one)))
      const press = action('map-pin-east').props.onPress
      await act(async () => {
        if (reason === 'unmounted') tree.unmount()
        else if (reason === 'regrouped') tree.update(map())
        else if (reason === 'recentered')
          tree.update(map(one, { ...origin, longitude: 73 }))
        else tree.update(map([]))
      })
      if (reason === 'restored') await act(async () => tree.update(map(one)))
      await act(async () => press())
      expect(select).not.toHaveBeenCalled()
      if (reason === 'restored') {
        await act(async () => action('map-pin-east').props.onPress())
        expect(select).toHaveBeenCalledExactlyOnceWith('east')
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a live Android pin uses the current selection handler after a same-place refresh', async () => {
  const { tree, map, select, action } = await mountPlaces()
  try {
    await act(async () => tree.update(map([entrances[0]])))
    const press = action('map-pin-east').props.onPress
    const refreshed = vi.fn()
    await act(async () => tree.update(map([{ ...entrances[0] }], origin, refreshed)))
    await act(async () => press())
    expect(select).not.toHaveBeenCalled()
    expect(refreshed).toHaveBeenCalledExactlyOnceWith('east')
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an Android cluster cannot open its retired place chooser after zooming out', async () => {
  const { tree, action } = await mountPlaces()
  try {
    const choose = action('map-cluster-east').props.onPress
    const wider = tree.root.findAll(
      (n) => n.props['aria-label'] === 'Wider' && n.props.onPress
    )[0]
    await act(async () => wider.props.onPress())
    expect(action('map-cluster-east').props['aria-haspopup']).toBeUndefined()
    await act(async () => choose())
    expect(action('map-cancel')).toBeUndefined()
    await act(async () => action('map-cluster-east').props.onPress())
    expect(action('map-cluster-east').props['aria-haspopup']).toBe('dialog')
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['removed', 'recentered', 'unmounted'])(
  'Android ignores a queued map choice when its location is %s',
  async (reason) => {
    const { tree, map, select, action } = await mountPlaces()
    try {
      await act(async () => action('map-cluster-east').props.onPress())
      const choose = action('map-place-west').props.onPress
      await act(async () => {
        if (reason === 'removed') tree.update(map(entrances.slice(0, 1)))
        else if (reason === 'recentered')
          tree.update(map(entrances, { ...origin, longitude: 73 }))
        else tree.unmount()
      })
      await act(async () => choose())
      expect(select).not.toHaveBeenCalled()
      if (reason === 'removed') {
        expect(action('map-cancel')).toBeUndefined()
        await act(async () => action('map-pin-east').props.onPress())
        expect(select).toHaveBeenCalledExactlyOnceWith('east')
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('a surviving Android map choice stays usable through a same-place data refresh', async () => {
  const { tree, map, select, action } = await mountPlaces()
  try {
    await act(async () => action('map-cluster-east').props.onPress())
    await act(async () => tree.update(map(entrances.map((marker) => ({ ...marker })))))
    await act(async () => action('map-place-west').props.onPress())
    expect(select).toHaveBeenCalledExactlyOnceWith('west')
  } finally {
    await act(async () => tree.unmount())
  }
})

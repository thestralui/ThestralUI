import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { TypographyProvider } from 'thestralui/styling'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { SameStyle } from '@thestralui/ui/behaviors/control-mode/drawnDesign'
import { PortableMap } from '@thestralui/ui/components/media/map/portable-map'
import { settleApplePayment } from '../../packages/platforms/native/src/device/apple-payment'

vi.mock('@thestralui/web/rendering/vector', () => ({ Svg: 'svg', Path: 'path' }))

const request = {
  merchantIdentifier: 'merchant.example.test',
  countryCode: 'US',
  currencyCode: 'USD',
  amount: '12.50',
  label: 'Lunch',
}
const token = { transactionIdentifier: 'transaction', paymentData: 'encrypted' }
const authorization = { authorizationID: 'sheet', ...token }

test('the payment sheet receives the exact amount and succeeds only after merchant acceptance', async () => {
  let accept!: (value: boolean) => void
  const processor = vi.fn(
    () =>
      new Promise<boolean>((resolve) => {
        accept = resolve
      })
  )
  const host = {
    startPayment: vi.fn(async () => authorization),
    finishPayment: vi.fn(async () => true),
  }
  const pending = settleApplePayment(host, request, processor)
  await vi.waitFor(() => expect(processor).toHaveBeenCalledWith(token))
  expect(host.startPayment).toHaveBeenCalledWith(request)
  expect(host.finishPayment).not.toHaveBeenCalled()
  accept(true)
  await expect(pending).resolves.toBe(true)
  expect(host.finishPayment).toHaveBeenCalledWith('sheet', true)
})

test('declines, transport failures and dismissed sheets never approve the bill', async () => {
  const host = {
    startPayment: vi.fn(async (): Promise<typeof authorization | null> => authorization),
    finishPayment: vi.fn(async () => true),
  }
  await expect(settleApplePayment(host, request, async () => false)).resolves.toBe(false)
  expect(host.finishPayment).toHaveBeenLastCalledWith('sheet', false)
  await expect(
    settleApplePayment(host, request, async () => {
      throw Error('offline')
    })
  ).rejects.toThrow('offline')
  expect(host.finishPayment).toHaveBeenLastCalledWith('sheet', false)
  host.startPayment.mockResolvedValueOnce(null)
  const process = vi.fn(async () => true)
  await expect(settleApplePayment(host, request, process)).resolves.toBe(false)
  await expect(settleApplePayment(undefined, request, process)).resolves.toBe(false)
  expect(process).not.toHaveBeenCalled()
  expect(host.finishPayment).toHaveBeenCalledTimes(2)
})

test('the native bridge preserves service, map and photo identities across actions and source changes', async () => {
  const signIn = vi.fn(async () => ({ user: 'verified' })),
    addPass = vi.fn(async () => true),
    choosePhoto = vi.fn(async () => 'new')
  const servicesModule = (globalThis as any).expo.modules.ThestralPlaces
  const original = Object.getOwnPropertyDescriptors(servicesModule)
  Object.assign(servicesModule, { signIn, addPass, choosePhoto })
  let tree: ReturnType<typeof create> | undefined
  try {
    const services =
      await import('@thestralui/ui/components/actions/system-service-button/system-services.native')
    const select = vi.fn(),
      press = vi.fn(),
      load = vi.fn()
    const config = createThestralUI(getDefaultThestralUIConfig('native'))
    const marker = { id: 'dining', title: 'Dining', latitude: 12, longitude: 77 }
    const cluster = vi.fn((count: number) => `Zoom to ${count} places`)
    const element = (source: string, disabled = false) => (
      <ThestralUIProvider config={config} defaultTheme="light">
        <services.SystemServiceButton
          kind="appleWallet"
          style={{ height: 46 }}
          disabled={disabled}
          onPress={press}
        />
        <services.Map
          label="Nearby"
          center={marker}
          markers={[marker, { ...marker, latitude: NaN }]}
          labels={{ zoomIn: 'Zoom in', zoomOut: 'Zoom out', cluster }}
          onSelect={select}
        />
        <services.LivePhoto
          label="Dinner"
          source={{ identifier: source }}
          poster={null}
          onLoad={load}
        />
      </ThestralUIProvider>
    )
    await act(async () => {
      tree = create(element('old'))
    })
    const mounted = tree!
    const host = (name: string) => mounted.root.findByType(name as any)
    expect(host('ServiceButtonView').props).toMatchObject({
      kind: 'appleWallet',
      preferredHeight: 46,
      enabled: true,
    })
    expect(host('ServiceButtonView').props.appearance).toBeUndefined()
    host('ServiceButtonView').props.onActivate()
    expect(press).toHaveBeenCalledOnce()
    expect(host('PlaceMapView').props).toMatchObject({
      camera: { latitude: 12, longitude: 77, zoom: 13 },
      places: [marker],
    })
    expect(Object.keys(host('PlaceMapView').props.camera).sort()).toEqual([
      'latitude',
      'longitude',
      'zoom',
    ])
    host('PlaceMapView').props.onSelectPlace({ nativeEvent: { id: 'dining' } })
    expect(select).toHaveBeenCalledWith('dining')
    expect(cluster).not.toHaveBeenCalled()
    await act(async () =>
      host('PlaceMapView').props.onClusterCounts({ nativeEvent: { counts: [2, 16] } })
    )
    expect(host('PlaceMapView').props.clusterLabels).toEqual({
      '2': 'Zoom to 2 places',
      '16': 'Zoom to 16 places',
    })
    await act(async () =>
      host('PairedPhotoView').props.onPhotoReady({ nativeEvent: { ready: true } })
    )
    expect(load).toHaveBeenCalledWith(true)
    expect(host('PairedPhotoView').props.style.opacity).toBe(1)
    await act(async () => mounted.update(element('new', true)))
    expect(host('PairedPhotoView').props.style.opacity).toBe(0)
    expect(host('ServiceButtonView').props.enabled).toBe(false)
    expect(host('ServiceButtonView').props.onActivate).toBeUndefined()
    await expect(services.signInWithApple()).resolves.toEqual({ user: 'verified' })
    await expect(services.chooseLivePhoto()).resolves.toBe('new')
    await services.addWalletPass('https://merchant.example/pass')
    expect(addPass).toHaveBeenLastCalledWith('https://merchant.example/pass')
    await services.addWalletPass()
    expect(addPass).toHaveBeenLastCalledWith(null)
  } finally {
    await act(async () => tree?.unmount())
    for (const key of ['signIn', 'addPass', 'choosePhoto']) delete servicesModule[key]
    Object.defineProperties(servicesModule, original)
  }
})

test('same-style portable cluster counters contain enlarged text with the touch target centered on the place', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const place = { latitude: 19, longitude: 72 }
  const markers = [
    { ...place, id: 'first', title: 'First' },
    { ...place, id: 'second', title: 'Second' },
  ]
  let tree!: ReturnType<typeof create>
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <TypographyProvider scale={3} language="ar">
          <SameStyle>
            <PortableMap
              label="Nearby"
              testID="map-check"
              center={place}
              markers={markers}
            />
          </SameStyle>
        </TypographyProvider>
      </ThestralUIProvider>
    )
  })
  await act(async () => {
    const viewport = tree.root.findAll(
      (node) =>
        node.props.testID === 'map-check' && typeof node.props.onLayout === 'function'
    )[0]
    viewport.props.onLayout({ nativeEvent: { layout: { width: 360, height: 260 } } })
  })
  const marker = tree.root.findAll(
    (node) =>
      node.props.testID === 'map-cluster-first' && node.props.minHeight !== undefined
  )[0]
  expect(marker).toBeDefined()
  const badge = marker.props.children.props
  expect(badge.minHeight).toBeGreaterThan(44)
  expect(badge.height).toBeUndefined()
  expect(badge.flexShrink).toBe(0)
  expect(marker.props.minHeight).toBeGreaterThanOrEqual(badge.minHeight)
  expect(marker.props.top + marker.props.minHeight / 2).toBe(130)
  const creditContainer = () =>
    tree.root.findAll(
      (node) =>
        node.props.flexWrap === 'wrap' && typeof node.props.onLayout === 'function'
    )[0]
  await act(async () => {
    creditContainer().props.onLayout({
      nativeEvent: { layout: { width: 300, height: 90 } },
    })
  })
  expect(creditContainer().props.position).toBe('relative')
  expect(marker.props.top + marker.props.minHeight / 2).toBe(85)
  await act(async () => tree.unmount())
})

test('PassKit can retry a declined charge with a fresh authorization on the same sheet', async () => {
  const second = {
    ...authorization,
    authorizationID: 'retry',
    transactionIdentifier: 'second',
  }
  const host = {
    startPayment: vi.fn(async () => authorization),
    finishPayment: vi.fn(async (id: string, accepted: boolean) =>
      id === 'sheet' ? second : accepted
    ),
    cancelPayment: vi.fn(async () => {}),
  }
  const process = vi.fn(
    async (payment: typeof token) => payment.transactionIdentifier === 'second'
  )
  await expect(settleApplePayment(host, request, process)).resolves.toBe(true)
  expect(host.startPayment).toHaveBeenCalledTimes(1)
  expect(host.finishPayment.mock.calls).toEqual([
    ['sheet', false],
    ['retry', true],
  ])
  expect(process.mock.calls).toEqual([
    [token],
    [{ ...token, transactionIdentifier: 'second' }],
  ])
  await expect(
    settleApplePayment(host, request, async () => {
      throw Error('transport')
    })
  ).rejects.toThrow('transport')
  expect(host.cancelPayment).toHaveBeenCalledWith('sheet')
  expect(host.finishPayment).toHaveBeenCalledTimes(2)
})

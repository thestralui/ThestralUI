import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  getPressLabelProps,
  MessageProvider,
  SystemLabel,
  ThestralUIProvider,
  Text,
  View,
} from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import {
  Field,
  useFieldControl,
  useFieldState,
} from '@thestralui/ui/components/forms/field/index'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { ScrollView } from '@thestralui/ui/components/layout/scroll-view/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { Alert } from 'react-native'
import {
  createRef,
  useImperativeHandle,
  StrictMode,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { Map } from '@thestralui/ui/components/actions/system-service-button/system-services.native'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  Modal: 'Modal',
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: vi.fn() },
  BackHandler: { addEventListener: () => ({ remove() {} }) },
  findNodeHandle: () => 1,
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(node: ReactNode, strict = false) {
  const frame = (
    <ThestralUIProvider config={config}>
      <MessageProvider
        messages={{
          'alertDialog.ok': 'Compris',
          'dialog.close': 'Fermer',
          'map.cluster': '{count} lieux près de {label}',
          'field.required': 'Requis',
          'slider.minimum': 'Bas',
          'slider.maximum': 'Haut',
        }}
      >
        <PortalProvider shouldAddRootHost>{node}</PortalProvider>
      </MessageProvider>
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(frame)
    else tree = create(strict ? <StrictMode>{frame}</StrictMode> : frame)
  })
  return tree!.root
}
const host = (id: string) =>
  tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.clearAllMocks()
})
test('native ScrollView passes ordinary content styles through and Spinner retains its caption', async () => {
  const root = await mount(
    <>
      <ScrollView testID="feed" contentContainerStyle={{ padding: 12 }} />
      <Spinner>
        <Text>Chargement</Text>
      </Spinner>
    </>
  )
  expect(host('feed').props.contentContainerStyle).toMatchObject({ padding: 12 })
  expect(root.findAllByType('ActivityIndicator' as never)).toHaveLength(1)
  expect(
    root.findAll((n) => typeof n.type === 'string' && n.children.includes('Chargement'))
  ).toHaveLength(1)
})
test('native keyboard translation preserves emoji and combining characters', async () => {
  const key = vi.fn()
  await mount(<Input native onKeyDown={key} testID="editor" />)
  for (const value of ['👩🏾‍💻', 'é'])
    await act(async () =>
      host('editor').props.onKeyPress({ nativeEvent: { key: value } })
    )
  expect(key.mock.calls.map(([event]) => event.key)).toEqual(['👩🏾‍💻', 'é'])
})
test('a native opaque icon gets an accessible name', () => {
  const Icon = () => <View />
  expect(getPressLabelProps(<Icon />, 'Fermer')).toMatchObject({ 'aria-label': 'Fermer' })
})
test('a dialog close uses the live caption of an opaque component before its icon fallback', async () => {
  function Content({ text }: { text?: string }) {
    return text ? <SystemLabel text={text} /> : <View />
  }
  const scene = (text?: string) => (
    <Dialog>
      <Dialog.Close testID="close">
        <Content text={text} />
      </Dialog.Close>
      <Dialog.Close testID="explicit" aria-label="Sortir">
        <Content text={text} />
      </Dialog.Close>
    </Dialog>
  )
  await mount(scene('Terminer'))
  expect(host('close').props.accessibilityLabel).toBe('Terminer')
  expect(host('explicit').props.accessibilityLabel).toBe('Sortir')
  await mount(scene('Retour'))
  expect(host('close').props.accessibilityLabel).toBe('Retour')
  await mount(scene())
  expect(host('close').props.accessibilityLabel).toBe('Fermer')
})
test('StrictMode presents one native alert and translates its default action', async () => {
  await mount(
    <AlertDialog native defaultOpen>
      <AlertDialog.Title>Paris</AlertDialog.Title>
    </AlertDialog>,
    true
  )
  expect(Alert.alert).toHaveBeenCalledOnce()
  expect(vi.mocked(Alert.alert).mock.calls[0][2]?.[0].text).toBe('Compris')
})
test('changing alert presentation shares open state and never overlays an outstanding OS alert', async () => {
  const change = vi.fn()
  const scene = (native: boolean) => (
    <AlertDialog native={native} defaultOpen onOpenChange={change}>
      <AlertDialog.Content>
        <AlertDialog.Title>Paris</AlertDialog.Title>
      </AlertDialog.Content>
    </AlertDialog>
  )
  await mount(scene(true))
  await mount(scene(false))
  expect(JSON.stringify(tree?.toJSON())).not.toContain('Paris')
  await act(async () => vi.mocked(Alert.alert).mock.calls[0][2]?.[0].onPress?.())
  expect(change).toHaveBeenCalledExactlyOnceWith(false)
  await mount(scene(true))
  expect(Alert.alert).toHaveBeenCalledOnce()
})
test('opaque translated alert parts render through the native modal', async () => {
  function Translation() {
    return <>Réserver</>
  }
  function Title() {
    return (
      <AlertDialog.Title>
        <Translation />
      </AlertDialog.Title>
    )
  }
  const root = await mount(
    <AlertDialog native defaultOpen>
      <AlertDialog.Portal>
        <AlertDialog.Content>
          <Title />
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog>
  )
  expect(Alert.alert).not.toHaveBeenCalled()
  expect(root.findByType(Translation).children).toEqual(['Réserver'])
})
function fieldEditor() {
  const editor = createRef<{
    control: ReturnType<typeof useFieldControl>
    state: ReturnType<typeof useFieldState>
  }>()
  function Editor() {
    const control = useFieldControl()
    const state = useFieldState()
    const ref = useRef(null)
    useImperativeHandle(editor, () => ({ control, state }), [control, state])
    const register = control.registerControl
    useLayoutEffect(
      () => register({ controlRef: ref, required: true, value: 'Paris' }),
      [register]
    )
    return null
  }
  return { Editor, editor }
}

test('required validation uses the field catalog independently of text layout', async () => {
  const { Editor, editor } = fieldEditor()
  await mount(
    <Field validationMode="onChange">
      <Editor />
    </Field>
  )
  await act(async () => editor.current!.control.onChange(''))
  expect(editor.current!.state.error).toBe('Requis')
})

test('Field uses rendered translation text for its name and hint', async () => {
  const { Editor, editor } = fieldEditor()
  function Translated() {
    return <>Ville</>
  }
  const layout = vi.fn()
  await mount(
    <Field validationMode="onChange">
      <Field.Label testID="label" onTextLayout={layout}>
        <Translated />
      </Field.Label>
      <Field.Description testID="hint">
        <Translated />
      </Field.Description>
      <Editor />
    </Field>
  )
  await act(async () => {
    host('label').props.onTextLayout({ nativeEvent: { lines: [{ text: 'Ville' }] } })
    host('hint').props.onTextLayout({
      nativeEvent: { lines: [{ text: 'Votre ' }, { text: 'ville' }] },
    })
  })
  expect(editor.current!.control.ariaProps).toMatchObject({
    accessibilityLabel: 'Ville',
    accessibilityHint: 'Votre ville',
  })
  expect(layout).toHaveBeenCalledOnce()
})
test('map cluster names use the active catalog with the map label and count', async () => {
  const root = await mount(
    <Map label="Paris" center={{ latitude: 0, longitude: 0 }} markers={[]} />
  )
  const map = root.findByType('PlaceMapView' as never)
  await act(async () => map.props.onClusterCounts({ nativeEvent: { counts: [2] } }))
  expect(map.props.clusterLabels).toEqual({ '2': '2 lieux près de Paris' })
})
test('native iOS range thumbs preserve individual labels beside catalog defaults', async () => {
  const root = await mount(
    <Slider native aria-label="Budget" defaultValue={[10, 90]}>
      <Slider.Thumb index={0} accessibilityLabel="Départ" />
      <Slider.Thumb index={1} />
    </Slider>
  )
  const labels = root
    .findAll(
      (n) => typeof n.type === 'string' && n.props.accessibilityRole === 'adjustable'
    )
    .map((n) => n.props.accessibilityLabel ?? n.props['aria-label'])
  expect(labels).toEqual(['Départ', 'Haut'])
})

test('a translation next to literal text cannot be truncated by the native alert parser', async () => {
  function Translation({ children }: { children: string }) {
    return <>{children === 'save' ? 'Enregistrer' : children}</>
  }
  const root = await mount(
    <AlertDialog native defaultOpen>
      <AlertDialog.Portal>
        <AlertDialog.Content>
          <AlertDialog.Title>
            <Translation>save</Translation> Paris?
          </AlertDialog.Title>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog>
  )
  expect(Alert.alert).not.toHaveBeenCalled()
  expect(root.findByType(Translation).children).toEqual(['Enregistrer'])
})

test('a translated title wrapper cannot disappear beside a static description', async () => {
  function Title({ children }: { children: string }) {
    return (
      <AlertDialog.Title>
        {children === 'save' ? 'Enregistrer' : children}
      </AlertDialog.Title>
    )
  }
  const root = await mount(
    <AlertDialog native defaultOpen>
      <AlertDialog.Portal>
        <AlertDialog.Content>
          <Title>save</Title>
          <AlertDialog.Description>Paris?</AlertDialog.Description>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog>
  )
  expect(Alert.alert).not.toHaveBeenCalled()
  expect(root.findByType(Title).findByType(AlertDialog.Title).props.children).toBe(
    'Enregistrer'
  )
})

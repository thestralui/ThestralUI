import '@testing-library/jest-dom'
import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { Alert } from '@thestralui/private-ui/alert'
import { Badge } from '@thestralui/private-ui/badge'
import { Chip } from '@thestralui/private-ui/chip'
import { Skeleton } from '@thestralui/private-ui/skeleton'
import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { Toast } from '@thestralui/ui/components/overlays/toast/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, MessageProvider } from 'thestralui/styling'
import {
  ActionPresentationProvider,
  useActionPresentation,
  type PresentationActions,
} from 'thestralui/glass/action'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { useImperativeHandle, createRef, type ReactNode } from 'react'

const config = createThestralUI(getDefaultThestralUIConfig())
const messages = {
  'alertDialog.action': 'Valider',
  'alertDialog.destructive': 'Supprimer',
  'alertDialog.cancel': 'Annuler',
  'alert.dismiss': 'Fermer',
  'badge.overflow': '+99',
  'breadcrumbs.label': 'Chemin',
  'breadcrumbs.overflow': 'Autres pages',
  'chip.remove': 'Retirer {label}',
  'skeleton.loading': 'Chargement',
  'toast.shortcut': '{shortcut} pour {label}',
  'toast.alt': 'Option',
  'sheet.handle': 'Ajuster',
  'presentation.share': 'Partager',
  'menu.copy': 'Copier',
}
function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThestralUIProvider config={config}>
      <MessageProvider messages={messages}>{children}</MessageProvider>
    </ThestralUIProvider>
  )
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the shared catalog supplies badge, breadcrumb, alert, chip and skeleton text', () => {
  const page = render(
    <>
      <Badge count={120} />
      <Breadcrumbs
        maxItems={3}
        items={['a', 'b', 'c', 'd'].map((label) => ({ label, href: '#' + label }))}
      />
      <Alert title="A" onDismiss={() => {}} />
      <Chip onRemove={() => {}}>Paris</Chip>
      <Skeleton />
      <Skeleton aria-label="Autre" />
    </>,
    { wrapper }
  )
  expect(page.getByText('+99')).toBeVisible()
  expect(page.getByRole('navigation', { name: 'Chemin' })).toBeVisible()
  for (const name of ['Autres pages', 'Fermer', 'Retirer Paris'])
    expect(page.getByRole('button', { name })).toBeVisible()
  for (const name of ['Chargement', 'Autre'])
    expect(page.getByRole('progressbar', { name })).toBeVisible()
})
test('icon-only alert actions have distinct translatable names and preserve overrides', () => {
  const page = render(
    <AlertDialog open>
      <AlertDialog.Portal>
        <AlertDialog.Content>
          <AlertDialog.Title>Continuer?</AlertDialog.Title>
          <AlertDialog.Action>✓</AlertDialog.Action>
          <AlertDialog.Destructive>
            <svg aria-hidden />
          </AlertDialog.Destructive>
          <AlertDialog.Cancel>×</AlertDialog.Cancel>
          <AlertDialog.Action aria-label="Oui">✓</AlertDialog.Action>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog>,
    { wrapper }
  )
  for (const name of ['Valider', 'Supprimer', 'Annuler', 'Oui'])
    expect(page.getByRole('button', { name })).toBeTruthy()
})
test('the language controls the order and modifier name of a toast shortcut', () => {
  const page = render(
    <Toast>
      <Toast.Viewport label="Boîte" portalToRoot={false} />
    </Toast>,
    { wrapper }
  )
  expect(page.getByRole('region', { name: 'Option+T pour Boîte' })).toBeTruthy()
})
test('an interactive Sheet handle exposes the localized label on a button', () => {
  const page = render(
    <Sheet open snapPoints={[80, 30]}>
      <Sheet.Handle />
      <Sheet.Container />
    </Sheet>,
    { wrapper }
  )
  expect(page.getByRole('button', { name: 'Ajuster', hidden: true })).toBeTruthy()
})
test('drawn share preview actions use catalog labels', () => {
  vi.stubGlobal('navigator', {
    ...navigator,
    share: vi.fn(),
    clipboard: { writeText: vi.fn() },
  })
  const handle = createRef<PresentationActions>()
  function Trigger() {
    const api = useActionPresentation()
    useImperativeHandle(handle, () => api, [api])
    return null
  }
  const page = render(
    <ActionPresentationProvider>
      <Trigger />
    </ActionPresentationProvider>,
    { wrapper }
  )
  act(() => {
    void handle.current!.share({
      title: 'Destination',
      items: [{ type: 'text', value: 'Paris' }],
    })
  })
  for (const name of ['Partager', 'Copier'])
    expect(page.getByRole('button', { name })).toBeVisible()
})

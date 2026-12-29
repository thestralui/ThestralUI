import { useContext } from 'react'
import {
  NativeMenuContext,
  NativePortal,
  NativePortalHost,
  NativePortalProvider,
} from 'thestralui/native'
import { Paragraph } from 'thestralui'

function MenuStatus() {
  const enabled = useContext(NativeMenuContext)
  return <Paragraph>{enabled ? 'Menu available' : 'Menu unavailable'}</Paragraph>
}

export function NativePortalMenuFixture() {
  return (
    <NativePortalProvider>
      <NativePortalHost name="preview" />
      <NativePortal hostName="preview">
        <Paragraph>Teleported menu</Paragraph>
      </NativePortal>
      <NativeMenuContext value={true}>
        <MenuStatus />
      </NativeMenuContext>
    </NativePortalProvider>
  )
}

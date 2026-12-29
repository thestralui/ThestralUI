import { encodeMenuItems } from '../../../runtime/ports/menu'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { nativeControlView } from '../../../styling/ports/native-controls'
import { useColorScheme, type ViewProps } from '../../../styling/ports/native-host'
import { useId } from 'react'
import { destinationProps } from './destination.native'
import type { OverflowProps } from './breadcrumbs.types'

type OverflowAction = {
  id: string
  identifier: string
  type: 'action'
  title: string
  accessibilityLabel?: string
  disabled: boolean
}
type Trigger = { systemImage: string; buttonVariant: string }
const Host = nativeControlView<
  ViewProps & {
    menuItems: OverflowAction[] | string
    onMenuAction(event: { nativeEvent: { id: string } }): void
  } & (
      | { configuration: Trigger & { label: string; dark: boolean } }
      | (Trigger & {
          controlLabel: string
          systemImageSize: number
          controlShape: string
        })
    )
>('Breadcrumbs')

export function Overflow({ items, label }: OverflowProps) {
  const { platform } = getNativeCapabilities()
  const android = platform === 'android'
  const dark = useColorScheme() === 'dark'
  const owner = useId()
  const size = android ? 48 : 44
  const commands = items.map((item, i) => ({
    id: owner + '/' + i,
    item,
    ...destinationProps(item),
  }))
  const menuItems = commands.map<OverflowAction>(({ id, item, onPress }) => ({
    id,
    identifier: id,
    type: 'action',
    title: item.label,
    accessibilityLabel: item.accessibilityLabel,
    disabled: !onPress,
  }))
  return (
    <Host
      accessible={false}
      {...(android
        ? {
            configuration: {
              label,
              systemImage: 'ellipsis',
              buttonVariant: 'plain',
              dark,
            },
          }
        : {
            controlLabel: label,
            systemImage: 'ellipsis',
            // Keep the default body-size symbol inside the fixed 44 pt menu button.
            systemImageSize: 17,
            controlShape: 'circle',
            buttonVariant: 'plain',
          })}
      style={{ width: size, height: size }}
      menuItems={encodeMenuItems(platform, menuItems)}
      onMenuAction={({ nativeEvent }) =>
        commands.find((item) => item.id === nativeEvent.id)?.onPress?.()
      }
    />
  )
}

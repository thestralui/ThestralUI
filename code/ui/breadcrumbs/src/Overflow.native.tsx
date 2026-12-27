import { getNativeCapabilities } from '@thestralui/core'
import { nativeControlView } from '@thestralui/native'
import { useColorScheme } from 'react-native'
import { useId } from 'react'
import { destinationProps } from './destination.native'
import type { OverflowProps } from './types'

const Host = nativeControlView('Breadcrumbs')

export function Overflow({ items, label }: OverflowProps) {
  const android = getNativeCapabilities().platform === 'android'
  const dark = useColorScheme() === 'dark'
  const owner = useId()
  const size = android ? 48 : 44
  const commands = items.map((item, i) => ({
    id: owner + '/' + i,
    item,
    ...destinationProps(item),
  }))
  const menuItems = commands.map(({ id, item, onPress }) => ({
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
      menuItems={android ? JSON.stringify(menuItems) : menuItems}
      onMenuAction={({ nativeEvent }: { nativeEvent: { id: string } }) =>
        commands.find((item) => item.id === nativeEvent.id)?.onPress?.()
      }
    />
  )
}

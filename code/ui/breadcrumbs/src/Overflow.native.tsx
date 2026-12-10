import { ControlSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { View } from '@thestralui/core'
import { ActionText } from './ActionText'
import { useState } from 'react'
import { destinationProps } from './destination.native'
import type { OverflowProps } from './types'

export function Overflow({ items, label, size }: OverflowProps) {
  const [open, setOpen] = useState(false)
  return (
    <View onAccessibilityEscape={() => setOpen(false)}>
      <View
        minWidth={44}
        minHeight={44}
        alignItems="center"
        justifyContent="center"
        cursor="pointer"
        accessible
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      >
        <ControlSymbol name="more" />
      </View>
      {open && (
        <View
          role="menu"
          accessibilityLabel={label}
          backgroundColor="background"
          borderColor="border-color"
          borderWidth={1}
          borderRadius="3"
          padding="2"
        >
          {items.map((item, index) => {
            const { onPress } = destinationProps(item)
            return (
              <ActionText
                key={index}
                accessible
                accessibilityRole="menuitem"
                accessibilityLabel={item.accessibilityLabel}
                accessibilityState={{ disabled: !onPress }}
                size={size}
                padding="2"
                onPress={
                  onPress &&
                  (() => {
                    setOpen(false)
                    onPress()
                  })
                }
              >
                {item.label}
              </ActionText>
            )
          })}
        </View>
      )}
    </View>
  )
}

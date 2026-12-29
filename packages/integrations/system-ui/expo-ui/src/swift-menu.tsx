'use client'

import type { ComponentType, ReactNode } from 'react'
import React from 'react'

import type { ExpoMenuAction, ExpoMenuViewProps } from './menu'

// the swiftui menu behind every native Menu and ContextMenu trigger on ios,
// composed from @expo/ui/swift-ui the same way @expo/ui's community MenuView
// is, minus `matchContents` on the Host. that flag copies each SwiftUI
// measurement back onto the host's yoga node as a fixed height, and yoga then
// measures the trigger's react-native children against that height, so trigger
// content can shrink but never grow: a row that mounts empty and fills in later
// stays at 0pt, and a streaming paragraph stays at its first line count. without
// the flag the host takes its height from the hosted react-native subtree like
// any other view, and RNHostView still sizes the SwiftUI side from that
// subtree's yoga bounds.

type SwiftUIModule = {
  Button: ComponentType<any>
  Image?: ComponentType<any>
  Label?: ComponentType<any>
  ContextMenu: ComponentType<any> & {
    Trigger: ComponentType<any>
    Items: ComponentType<any>
    Preview?: ComponentType<any>
  }
  Host: ComponentType<any>
  Menu: ComponentType<any>
  RNHostView: ComponentType<any>
  Section: ComponentType<any>
  Toggle: ComponentType<any>
}

type SwiftUIModifiersModule = {
  disabled: (value: boolean) => unknown
  accessibilityHidden?: (hidden: boolean) => unknown
  imageScale?: (scale: string) => unknown
  font?: (props: { weight: string }) => unknown
  foregroundStyle?: (color: string) => unknown
  menuActionDismissBehavior?: (value: 'disabled') => unknown
}

export function createSwiftMenu(
  {
    swiftUI,
    modifiers,
  }: {
    swiftUI: SwiftUIModule
    modifiers: SwiftUIModifiersModule
  },
  resolveMenuAsset: (id: number) => { uri: string } | undefined
): ComponentType<ExpoMenuViewProps> {
  const { Button, ContextMenu, Host, Menu, RNHostView, Section, Toggle } = swiftUI

  function renderAction(
    action: ExpoMenuAction,
    onPressAction: ExpoMenuViewProps['onPressAction']
  ): ReactNode {
    if (action.attributes?.hidden) return null
    const { subactions, displayInline, state, attributes, image, title } = action
    const systemImage = typeof image === 'string' ? image : undefined

    const { Image: SwiftUIImage, Label } = swiftUI
    // SwiftUI.Label provides the spoken title. Do not read its icon twice.
    const decoration =
      title && modifiers.accessibilityHidden ? [modifiers.accessibilityHidden(true)] : []
    const source = typeof image === 'number' ? resolveMenuAsset(image) : image
    const uri =
      source && typeof source === 'object' && 'uri' in source ? source.uri : undefined
    // SwiftUI.Image.uiImage synchronously reads a local file. Never send
    // a network URL to that loader.
    const icon =
      SwiftUIImage && typeof uri === 'string' && uri.startsWith('file://') ? (
        <SwiftUIImage uiImage={uri} modifiers={decoration} />
      ) : undefined
    const symbol = action.symbol
    const treatments: unknown[] = []
    if (symbol?.scale && modifiers.imageScale)
      treatments.push(modifiers.imageScale(symbol.scale))
    if (symbol?.weight && modifiers.font)
      treatments.push(modifiers.font({ weight: symbol.weight }))
    const tint = symbol?.hierarchicalColor ?? symbol?.paletteColors?.[0]
    if (tint && modifiers.foregroundStyle)
      treatments.push(modifiers.foregroundStyle(tint))
    const symbolIcon =
      symbol && SwiftUIImage ? (
        <SwiftUIImage
          systemName={symbol.name}
          modifiers={[...decoration, ...treatments]}
        />
      ) : undefined
    const customLabel =
      (icon || symbolIcon) && Label ? (
        <Label title={title} icon={icon ?? symbolIcon} />
      ) : undefined
    const effects: unknown[] = []
    if (attributes?.disabled) effects.push(modifiers.disabled(true))
    if (action.preventCloseOnSelect && modifiers.menuActionDismissBehavior)
      effects.push(modifiers.menuActionDismissBehavior('disabled'))
    const itemModifiers = effects.length ? effects : undefined
    if (subactions && subactions.length > 0) {
      const children = subactions.map((sub) => renderAction(sub, onPressAction))
      if (displayInline) {
        return (
          <Section key={action.id} title={title}>
            {children}
          </Section>
        )
      }
      return (
        <Menu
          key={action.id}
          label={customLabel ?? title}
          systemImage={systemImage}
          modifiers={itemModifiers}
        >
          {children}
        </Menu>
      )
    }

    const fire = () => onPressAction?.({ nativeEvent: { event: action.id } })

    if (!attributes?.destructive && (state === 'on' || state === 'off')) {
      return (
        <Toggle
          key={action.id}
          label={customLabel ? undefined : title}
          systemImage={systemImage}
          isOn={state === 'on'}
          onIsOnChange={fire}
          modifiers={itemModifiers}
        >
          {customLabel}
        </Toggle>
      )
    }

    return (
      <Button
        key={action.id}
        label={customLabel ? undefined : title}
        systemImage={
          state === 'mixed' ? 'minus' : state === 'on' ? 'checkmark' : systemImage
        }
        role={attributes?.destructive ? 'destructive' : undefined}
        modifiers={itemModifiers}
        onPress={fire}
      >
        {customLabel}
      </Button>
    )
  }

  return function ExpoUIMenuView({
    colorScheme,
    actions,
    onPressAction,
    shouldOpenOnLongPress,
    title,
    preview,
    children,
  }: ExpoMenuViewProps) {
    const items = actions.map((action) => renderAction(action, onPressAction))
    const body = title ? <Section title={title}>{items}</Section> : items
    // RNHostView takes exactly one element, so the trigger children ride in a
    // fragment
    const trigger = (
      <RNHostView matchContents>
        <>{children}</>
      </RNHostView>
    )
    return (
      <Host ignoreSafeArea="all" colorScheme={colorScheme}>
        {shouldOpenOnLongPress ? (
          <ContextMenu>
            <ContextMenu.Trigger>{trigger}</ContextMenu.Trigger>
            <ContextMenu.Items>{body}</ContextMenu.Items>
            {preview && ContextMenu.Preview && (
              <ContextMenu.Preview>
                <RNHostView matchContents>
                  <>{preview}</>
                </RNHostView>
              </ContextMenu.Preview>
            )}
          </ContextMenu>
        ) : (
          <Menu label={trigger}>{body}</Menu>
        )}
      </Host>
    )
  }
}

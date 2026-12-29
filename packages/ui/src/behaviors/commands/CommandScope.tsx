import { useEffect, type ComponentType, type PropsWithChildren } from 'react'

export interface AppCommand {
  id: string
  title: string
  key: string
  focusSearch?: boolean
  shift?: boolean
  enabled?: boolean
  onPress: () => void
}

type ValueEvent = { nativeEvent: { value: string } }
type CommandsHost = ComponentType<
  PropsWithChildren<{
    style: { flex: number }
    accessible: boolean
    commands: Omit<AppCommand, 'onPress'>[]
    onInvoke(event: ValueEvent): void
  }>
>

export function createCommandScope(Commands: CommandsHost, isAndroid: boolean) {
  return function CommandScope({
    children,
    commands,
  }: PropsWithChildren<{ commands: readonly AppCommand[] }>) {
    // Editing commands already live in UIKit's Edit menu and target the current editor.
    const navigation = isAndroid ? commands : commands.filter((item) => item.key !== 'z')
    // A screen navigator has no intrinsic height. Its command host must fill the parent.
    return (
      <Commands
        style={{ flex: 1 }}
        accessible={false}
        commands={navigation.map(({ id, key, title, shift, enabled, focusSearch }) => ({
          id,
          key,
          title,
          shift: !!shift,
          ...(focusSearch === undefined ? {} : { focusSearch }),
          enabled: enabled !== false,
        }))}
        onInvoke={(event: ValueEvent) =>
          navigation
            .find((item) => item.id === event.nativeEvent.value && item.enabled !== false)
            ?.onPress()
        }
      >
        {children}
      </Commands>
    )
  }
}

type Shortcut = {
  key: string
  shiftKey: boolean
  preventDefault(): void
}

export function createShortcutScope(
  subscribe: (dispatch: (shortcut: Shortcut) => void) => () => void
) {
  return function CommandScope({
    children,
    commands,
  }: PropsWithChildren<{ commands: readonly AppCommand[] }>) {
    useEffect(
      () =>
        subscribe((event) => {
          const key = event.key.toLowerCase()
          const command = commands.find(
            (item) =>
              item.key === key &&
              !!item.shift === event.shiftKey &&
              item.enabled !== false
          )
          if (command) {
            event.preventDefault()
            command.onPress()
          }
        }),
      [commands]
    )
    return <>{children}</>
  }
}

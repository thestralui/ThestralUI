import { useEffect, type PropsWithChildren } from 'react'
import { observeCommands } from '../../runtime/ports/card-move'
import type { AppCommand } from './CommandScope'

export function CommandScope({
  children,
  commands,
}: PropsWithChildren<{ commands: readonly AppCommand[] }>) {
  useEffect(() => {
    return observeCommands((key, event) => {
      const command = commands.find(
        (item) =>
          item.key === key && !!item.shift === event.shiftKey && item.enabled !== false
      )
      if (command) {
        event.preventDefault()
        command.onPress()
      }
    })
  }, [commands])
  return <>{children}</>
}

'use client'

import { useLayoutEffect, useMemo, useRef } from 'react'
import { useEvent } from '@thestralui/ui/runtime/event/index'
import type { ElementProps, FloatingInteractionContext, UseTypeaheadProps } from './types'
import { stopEvent } from '@thestralui/web/overlay/floating'

// typeahead: character buffer matching against list items
// ported from floating-ui/react useTypeahead
export function useTypeahead(
  context: Pick<FloatingInteractionContext, 'open' | 'dataRef'> &
    Partial<FloatingInteractionContext>,
  props: UseTypeaheadProps
): ElementProps {
  const { open, dataRef } = context
  const {
    listRef,
    activeIndex,
    onMatch,
    onTypingChange,
    enabled = true,
    findMatch = null,
    resetMs = 750,
    ignoreKeys = [],
    selectedIndex = null,
  } = props

  const initialIndex = selectedIndex ?? activeIndex ?? -1
  const bufferRef = useRef({
    timer: 0 as number | ReturnType<typeof setTimeout>,
    text: '',
    start: initialIndex as number | null,
    match: null as number | null,
  })

  useLayoutEffect(() => {
    const buffer = bufferRef.current
    if (open) {
      clearTimeout(buffer.timer)
      buffer.match = null
      buffer.text = ''
    }
  }, [open])

  useLayoutEffect(() => {
    const buffer = bufferRef.current
    if (open && !buffer.text) buffer.start = initialIndex
  }, [open, initialIndex])

  const setTypingChange = useEvent((value: boolean) => {
    if (!!dataRef.current.typing !== value) {
      dataRef.current.typing = value
      onTypingChange?.(value)
    }
  })

  const onKeyDown = useEvent((event: React.KeyboardEvent) => {
    const buffer = bufferRef.current
    const listContent = listRef.current
    if (!listContent) return
    const { key } = event
    function match(items: Array<string | null>) {
      const query = buffer.text
      const normalized = query.toLocaleLowerCase()
      const found = findMatch
        ? findMatch(items, query)
        : items.find((item) => item?.toLocaleLowerCase().startsWith(normalized))
      return found ? listContent.indexOf(found) : -1
    }

    if (buffer.text.length > 0 && buffer.text[0] !== ' ') {
      if (match(listContent) === -1) {
        setTypingChange(false)
      } else if (key === ' ') {
        stopEvent(event)
      }
    }

    if (
      ignoreKeys.includes(key) ||
      // character key
      key.length !== 1 ||
      // modifier key
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return
    }

    if (open && key !== ' ') {
      stopEvent(event)
      setTypingChange(true)
    }

    // bail out if the list contains a word like "llama" or "aaron"
    const allowRapidSuccessionOfFirstLetter = listContent.every((text) =>
      text ? text[0]?.toLocaleLowerCase() !== text[1]?.toLocaleLowerCase() : true
    )

    // allows the user to cycle through items that start with the same letter
    // in rapid succession
    if (allowRapidSuccessionOfFirstLetter && buffer.text === key) {
      buffer.text = ''
      buffer.start = buffer.match
    }

    buffer.text += key
    clearTimeout(buffer.timer)
    buffer.timer = setTimeout(() => {
      buffer.text = ''
      buffer.start = buffer.match
      setTypingChange(false)
    }, resetMs)

    const start = (buffer.start || 0) + 1
    const index = match([...listContent.slice(start), ...listContent.slice(0, start)])

    if (index !== -1) {
      onMatch?.(index)
      buffer.match = index
    } else if (key !== ' ') {
      buffer.text = ''
      setTypingChange(false)
    }
  })

  return useMemo(() => {
    if (!enabled) return {}
    return {
      reference: { onKeyDown },
      floating: {
        onKeyDown,
        onKeyUp(event: React.KeyboardEvent) {
          if (event.key === ' ') setTypingChange(false)
        },
      },
    }
  }, [enabled, onKeyDown, setTypingChange])
}

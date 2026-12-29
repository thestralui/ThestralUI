import { useLayoutEffect, useState, type RefObject } from 'react'

export function createPresentationHosts<Host>(
  nativeControlView: (name: 'Sheet' | 'Popover' | 'Dialog') => Host
) {
  function presentation(name: 'Sheet' | 'Popover' | 'Dialog') {
    return { Host: nativeControlView(name), name }
  }
  return {
    sheet: presentation('Sheet'),
    popover: presentation('Popover'),
    dialog: presentation('Dialog'),
  }
}

export function useAnchorTag(
  open: boolean | undefined,
  needsAnchor: boolean,
  anchorRef: RefObject<unknown> | null | undefined,
  children: unknown,
  readTag: (source: unknown) => number | undefined | null
) {
  const [anchorTag, setAnchorTag] = useState<number | null>()
  // Refs can point to a replacement trigger after any React commit without
  // changing identity. Read the mounted native tag after refs are attached.
  useLayoutEffect(() => {
    if (open && needsAnchor) {
      const source = anchorRef?.current
      setAnchorTag(source ? readTag(source) : null)
    } else {
      setAnchorTag(undefined)
    }
  }, [anchorRef, needsAnchor, open, children, readTag])

  return anchorTag
}

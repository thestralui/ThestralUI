import { mergeIfNotShallowEqual } from './is-equal-shallow'
import { useState } from 'react'
import { getMediaState } from '../media/useMedia'
import type {
  ComponentSetStateShallow,
  DisposeFn,
  AllGroupContexts,
} from '../types/types'

const isProd = process.env.NODE_ENV === 'production'

type SubscribeToContextGroupProps = {
  setStateShallow: ComponentSetStateShallow
  pseudoGroups?: Set<string>
  mediaGroups?: Set<string>
  groupContext: AllGroupContexts
}

export const useGroupSetRevision = (
  pseudoGroups: Set<string> | undefined,
  mediaGroups: Set<string> | undefined
) => {
  const [previous, setPrevious] = useState({ pseudoGroups, mediaGroups, revision: 0 })

  if (
    !setsEqual(previous.pseudoGroups, pseudoGroups) ||
    !setsEqual(previous.mediaGroups, mediaGroups)
  ) {
    setPrevious({
      pseudoGroups,
      mediaGroups,
      revision: previous.revision + 1,
    })
    return previous.revision + 1
  }

  return previous.revision
}

const setsEqual = (a: Set<string> | undefined, b: Set<string> | undefined) => {
  if (a === b) return true
  if (!a || !b || a.size !== b.size) return false
  for (const value of a) {
    if (!b.has(value)) return false
  }
  return true
}

export const subscribeToContextGroup = (props: SubscribeToContextGroupProps) => {
  const { pseudoGroups, mediaGroups, groupContext } = props
  if (pseudoGroups || mediaGroups) {
    if (!isProd && process.env.NODE_ENV === 'development' && !groupContext) {
      console.debug(`No context group found`)
    }

    const disposables = new Set<DisposeFn>()

    if (pseudoGroups) {
      for (const name of pseudoGroups) {
        disposables.add(createGroupListener(name, props))
      }
    }

    if (mediaGroups) {
      for (const name of mediaGroups) {
        disposables.add(createGroupListener(name, props))
      }
    }

    return () => {
      disposables.forEach((d) => d())
    }
  }
}

const createGroupListener = (
  name: string,
  {
    setStateShallow,
    pseudoGroups,
    mediaGroups,
    groupContext,
  }: SubscribeToContextGroupProps
): DisposeFn => {
  const parent = groupContext?.[name]

  if (!parent) {
    return () => {}
  }

  const dispose = parent.subscribe(({ layout, pseudo }) => {
    setStateShallow((prev) => {
      let didChange = false
      const group = prev.group?.[name] || {
        pseudo: {},
        media: {},
      }

      if (pseudo && pseudoGroups?.has(name)) {
        group.pseudo ||= {}
        const next = mergeIfNotShallowEqual(group.pseudo, pseudo)
        if (next !== group.pseudo) {
          Object.assign(group.pseudo, pseudo)
          didChange = true
        }
      } else if (layout) {
        if (mediaGroups) {
          group.media ||= {}
          const mediaState = getMediaState(mediaGroups, layout)
          const next = mergeIfNotShallowEqual(group.media, mediaState)
          if (next !== group.media) {
            Object.assign(group.media, next)
            didChange = true
          }
        }
        if (layout.width !== undefined) {
          const last = group.layout
          if (
            !last ||
            Math.abs(last.width - layout.width) >= 0.5 ||
            Math.abs(last.height - layout.height) >= 0.5
          ) {
            group.layout = layout
            didChange = true
          }
        }
      }

      if (didChange) {
        return {
          group: {
            ...prev.group,
            [name]: group,
          },
        }
      }

      return prev
    })
  })

  return () => {
    dispose()
    // we no longer have any active group, need to remove state so the style updates
    setStateShallow({
      group: {},
    })
  }
}

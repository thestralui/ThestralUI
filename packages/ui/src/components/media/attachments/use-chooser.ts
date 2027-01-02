import { useReducer, useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { useValueField } from '../../forms/field/use-value-field'
import type { AttachmentProps, PickedAsset, PickError, PickResult } from './asset.types'
import { selectionError } from './selection.model'

const empty: readonly PickedAsset[] = []
type Target = { focus?(): void }
function sameSelection(a: readonly PickedAsset[], b: readonly PickedAsset[]) {
  return a.length === b.length && a.every((asset, i) => asset === b[i])
}

export function useChooser<R extends { limit: number }>(
  props: AttachmentProps<R>,
  request: R,
  accepts: (asset: PickedAsset) => boolean,
  policy: string
) {
  const [announced, announce] = useState<number>()
  const field = useValueField<readonly PickedAsset[], Target>(props, empty, {
    equals: sameSelection,
    onAccept: (value) => announce(value.length),
  })
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<PickError>()
  const active = useRef<object | null>(null)
  const locked = field.disabled || field.readOnly || !!props.loading || !!props.error
  const owner = useRef(field.value)
  const invalidate = useEvent(() => {
    active.current = null
    setPending(false)
    setFailure(undefined)
    announce(undefined)
  })
  useIsomorphicLayoutEffect(() => {
    if (!sameSelection(owner.current, field.value) && active.current) invalidate()
    owner.current = field.value
  }, [field.value, invalidate])
  useIsomorphicLayoutEffect(() => {
    invalidate()
    return () => {
      active.current = null
    }
  }, [locked, request.limit, policy, props.maxBytesPerFile, props.name, invalidate])

  // Validate on exit after useValueField has published the owner's accepted value.
  // A refused edit still closes the focus session with the previous array.
  const [edits, endEdit] = useReducer((count) => count + 1, 0)
  useIsomorphicLayoutEffect(() => {
    if (edits) field.onBlur()
  }, [edits, field.onBlur])

  const finish = useEvent((token: object, result: PickResult) => {
    if (active.current !== token || locked) return
    active.current = null
    setPending(false)
    if (result.status === 'cancelled') {
      props.onCancel?.()
    } else {
      const error =
        result.status === 'error'
          ? result.error
          : selectionError(result.assets, accepts, request.limit, props.maxBytesPerFile)
      if (error) {
        setFailure(error)
        props.onError?.(error)
      } else if (result.status === 'picked') field.setValue(result.assets)
    }
    endEdit()
  })
  const begin = useEvent((read: () => Promise<PickResult>) => {
    if (locked || active.current) return false
    const token = {}
    active.current = token
    field.onFocus()
    setPending(true)
    setFailure(undefined)
    announce(undefined)
    const failed = () => finish(token, { status: 'error', error: { code: 'read' } })
    try {
      // Do not defer activation. Browsers require the original user gesture.
      read().then((result) => finish(token, result), failed)
    } catch {
      failed()
    }
    return true
  })
  const remove = useEvent((id: string) => {
    if (locked || active.current) return
    field.onFocus()
    setFailure(undefined)
    field.setValue(field.value.filter((item) => item.id !== id))
    endEdit()
  })
  return { field, locked: locked || pending, pending, failure, announced, begin, remove }
}

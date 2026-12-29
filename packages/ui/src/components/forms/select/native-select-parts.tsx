import { isWeb } from '../../../runtime/environment'
import React, {
  createContext,
  memo,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  type ReactElement,
} from 'react'

type Publish = (key: string, part: ReactElement | null) => void
const Source = /* @__PURE__ */ createContext<Publish | null>(null)

// An app component must run under React so its hooks and context are live.
// The source may render several choices, or none after a conditional change.
export const PartSource = /* @__PURE__ */ memo(function PartSource({
  source,
  register,
}: {
  source: ReactElement
  register: (source: ReactElement, key: string, part: ReactElement | null) => void
}) {
  const publish = useCallback<Publish>(
    (key, part) => register(source, key, part),
    [source, register]
  )
  return <Source.Provider value={publish}>{source}</Source.Provider>
})

export function collectiblePart<T extends React.ComponentType<any>>(Part: T): T {
  if (process.env.THESTRALUI_TARGET === 'web' || isWeb) return Part
  function Collectible(props: React.ComponentProps<T>) {
    const publish = useContext(Source)
    const key = useId()
    useLayoutEffect(() => {
      if (!publish) return
      publish(key, React.createElement(Part, props))
      return () => publish(key, null)
    }, [publish, key, props])
    return publish ? null : <Part {...props} />
  }
  return Object.assign(Collectible, Part)
}

export type NativeTriggerState = {
  disabled?: boolean
  placeholder?: string
  label?: string
  labelledBy?: string
}
export const NativeTriggerContext = React.createContext<React.Dispatch<
  React.SetStateAction<NativeTriggerState | null>
> | null>(null)

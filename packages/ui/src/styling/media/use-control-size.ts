import { isWeb } from '../../runtime/environment'
import { useMedia } from './useMediaSubscription'

// Resolve non-style consumers of a control preset with the active media and
// platform. The styled frame still receives the original conditional value.
export function useControlSize(
  value: unknown,
  scheme: string | undefined,
  isAndroid: boolean
) {
  const media = useMedia()
  if (value == null || typeof value === 'boolean') return value ?? 'md'
  const platform = isWeb ? 'web' : isAndroid ? 'android' : 'ios'
  const clauses =
    typeof value === 'string'
      ? value.split(/\s+/).map((clause) => {
          const parts = clause.split(':')
          const size = parts.pop()
          return [parts.join(':') || 'default', size] as const
        })
      : Object.entries(value)
  let active: string | boolean = 'md'
  for (const [conditions, branch] of clauses) {
    if (
      conditions
        .split(':')
        .every(
          (key) =>
            key === 'default' ||
            key === platform ||
            (!isWeb && key === 'native') ||
            key === scheme ||
            media[key as keyof typeof media]
        )
    ) {
      if (typeof branch === 'string') active = branch
      else if (typeof branch === 'boolean') active = branch
    }
  }
  return active
}

type Events = object

export type EventHandler<E extends Events> = (event: E) => void

export function composeEventHandlers<E extends Events>(
  og?: EventHandler<E> | null,
  next?: EventHandler<E> | null,
  { checkDefaultPrevented = true } = {}
) {
  if (!og || !next) {
    return next || og || undefined
  }
  return (event: E) => {
    og(event)
    const state = event as { defaultPrevented?: boolean; isCanceled?: boolean }
    const prevented =
      event && typeof event === 'object' && (state.defaultPrevented || state.isCanceled)
    if (!checkDefaultPrevented || !prevented) {
      return next(event)
    }
  }
}

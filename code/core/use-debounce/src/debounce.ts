// TODO doesn't return value of the function called :/

export function debounce<A extends Function>(
  func: A,
  wait?: number,
  leading?: boolean
): A & {
  cancel: () => void
} {
  let timeout: any
  let isCancelled = false

  function debounced(this: any) {
    isCancelled = false
    const args = arguments
    if (leading && !timeout) {
      func.apply(this, args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      timeout = null
      if (!(leading || isCancelled)) {
        func.apply(this, args)
      }
      isCancelled = false
    }, wait)
  }

  debounced.cancel = () => {
    isCancelled = true
  }

  return debounced as any
}

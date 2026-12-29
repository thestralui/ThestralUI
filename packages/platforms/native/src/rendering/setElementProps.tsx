type MeasurableElement = {
  getBoundingClientRect?: () => DOMRect | undefined
  unstable_getBoundingClientRect?: () => DOMRect
}

export function setElementProps(element: MeasurableElement | null) {
  if (element && !element.getBoundingClientRect) {
    element.getBoundingClientRect = () => {
      if (element.unstable_getBoundingClientRect != null) {
        return element.unstable_getBoundingClientRect()
      }
    }
  }
}

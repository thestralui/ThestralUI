import { Dimensions } from 'react-native'

export const initialLargeText = (accessibilityTextScale: number) =>
  Dimensions.get('window').fontScale > accessibilityTextScale

export function observeLargeText(
  publish: (large: boolean) => void,
  accessibilityTextScale: number
) {
  const subscription = Dimensions.addEventListener(
    'change',
    ({ window }: { window: { fontScale: number } }) => {
      publish(window.fontScale > accessibilityTextScale)
    }
  )
  publish(initialLargeText(accessibilityTextScale))
  return () => subscription.remove()
}

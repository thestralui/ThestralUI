// Match the two ActivityIndicator sizes on React Native and the web.
const sizes = { small: 20, large: 36 }

export function spinnerSize(size: keyof typeof sizes = 'small'): {
  diameter: number
  radius: number
} {
  const diameter = sizes[size]
  return { diameter, radius: diameter / 2 }
}

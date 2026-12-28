import { View } from 'thestralui'

const gradient = 'radial-gradient(var(--color-9), transparent 70%)'

export function StyleProp() {
  return (
    <>
      <style>{'.style-probe-surface { background-color: red; }'}</style>
      <View testID="style-prop" style={{ background: gradient }} />
      <View
        testID="class-name"
        className="style-probe-surface"
        width={100}
        height={100}
        cursor="pointer"
        pointerEvents="auto"
        onPress={() => {}}
      />
    </>
  )
}

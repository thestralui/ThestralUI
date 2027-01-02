import { Path, Svg } from '../../../runtime/ports/vector'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/types/native-view'

const marks = {
  upload: 'M12 16V3m-5 5 5-5 5 5M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 13h8m-8 4h5',
  video: 'M9 6.5v11L18 12Z',
}

export function AttachmentIcon({ name }: { name: keyof typeof marks }) {
  const color = useTheme().color?.val
  const size = name === 'video' ? 36 : 24
  return (
    <View aria-hidden pointerEvents="none" flexShrink={0}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={marks[name]}
          stroke={color}
          fill={name === 'video' ? color : 'none'}
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  )
}

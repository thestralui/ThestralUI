import { Children, type ReactNode } from 'react'
import { View } from '../../navigation/navigation-stack/navigation-primitives'
const fill = { position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' } as const
/** Group photos inside a bounded media frame. The centered layout keeps a narrow trailing preview. */
export function MediaMosaic({
  primary,
  secondary,
  tertiary,
  gap = 2,
  layout = 'leading',
  trailing,
  cornerRadius = 0,
  columnWeights,
}: {
  primary: ReactNode
  secondary?: ReactNode
  tertiary?: ReactNode
  gap?: number
  layout?: 'leading' | 'centered'
  trailing?: ReactNode
  cornerRadius?: number
  columnWeights?: { primary?: number; supporting?: number; trailing?: number }
}) {
  const centered = layout === 'centered'
  const cell = { ...fill, borderRadius: cornerRadius }
  const supporting = (secondary != null || tertiary != null) && (
    <View
      style={{
        position: 'relative',
        flex: columnWeights?.supporting ?? (centered ? 2 : 1),
        minWidth: 0,
        gap,
      }}
    >
      {secondary != null && <View style={cell}>{secondary}</View>}
      {tertiary != null && <View style={cell}>{tertiary}</View>}
    </View>
  )
  const previews = centered ? Children.toArray(trailing) : []
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap }}>
      {centered && supporting}
      <View style={{ ...cell, flex: columnWeights?.primary ?? 2, minWidth: 0 }}>
        {primary}
      </View>
      {!centered && supporting}
      {previews.length > 0 && (
        <View style={{ flex: columnWeights?.trailing ?? 0.8, minWidth: 0, gap }}>
          {previews.map((preview, index) => (
            <View key={index} style={cell}>
              {preview}
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

import { isAndroid, isIos, isWeb } from '../../../runtime/environment'
import { Path, Svg } from '../../../runtime/ports/vector'
import { useTheme } from '../../../styling/theme/useTheme'
import { View } from '../../../styling/types/native-view'
import { Button } from '../../actions/button/button.skin'
import { useControlSymbolSize } from '../icon/use-control-symbol-size'

const speaker = 'M11 4 5.5 9H2v6h3.5l5.5 5Z'
const paths = {
  play: 'M6 4.5a1 1 0 0 1 1.55-.84l12 7.5a1 1 0 0 1 0 1.68l-12 7.5A1 1 0 0 1 6 19.5Z',
  pause: 'M6 4h4v16H6ZM14 4h4v16h-4Z',
  replay: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 .5 6',
  loud: speaker + 'M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14',
  silent: speaker + 'M16 9l6 6m0-6-6 6',
  captions:
    'M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM10 10a2.5 2.5 0 1 0 0 4M18 10a2.5 2.5 0 1 0 0 4',
  fullscreen: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
}
const symbols = {
  play: 'play.fill',
  pause: 'pause.fill',
  replay: 'arrow.counterclockwise',
  loud: 'speaker.wave.2.fill',
  silent: 'speaker.slash.fill',
  captions: 'captions.bubble',
  fullscreen: 'arrow.up.left.and.arrow.down.right',
}

type Props = {
  system: boolean
  name: keyof typeof paths
  label: string
  testID?: string
  active?: boolean
  onPress(): void
}

export function PlayerButton({ system, name, label, testID, active, onPress }: Props) {
  const color = useTheme().color?.val
  const icon = Math.min(28, useControlSymbolSize({ baseSize: 21 }))
  const side = isWeb ? 36 : isAndroid ? 48 : 44
  const native = system && isIos
  const filled = name === 'pause' || name === 'play'
  return (
    <Button
      native={native}
      variant={active ? 'soft' : 'quiet'}
      aria-label={label}
      accessibilityLabel={label}
      aria-pressed={active}
      testID={testID}
      onPress={onPress}
      flexShrink={0}
      {...(native
        ? { systemImage: symbols[name], circular: true, iconSize: Math.round(icon * 0.8) }
        : { width: side, height: side, minHeight: side, borderRadius: side, padding: 0 })}
    >
      {!native && (
        <View aria-hidden pointerEvents="none" flexShrink={0}>
          <Svg width={icon} height={icon} viewBox="0 0 24 24">
            <Path
              d={paths[name]}
              stroke={color}
              strokeWidth={filled ? 1 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={filled ? color : 'none'}
            />
          </Svg>
        </View>
      )}
    </Button>
  )
}

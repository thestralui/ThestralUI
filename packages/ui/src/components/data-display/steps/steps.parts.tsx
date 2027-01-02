'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isWeb } from '../../../runtime/environment'
import { numberFormat, numericSequence } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Progress } from '../../feedback/progress/progress.skin'
import { ControlSymbol } from '../../media/icon/control-symbol'
import { Milestones, uniqueMilestones } from './milestones'
import type { StepsProps } from './steps.types'

export function Steps(props: StepsProps) {
  const {
    completed,
    label,
    testID,
    currentLabel = 'Current',
    completedLabel = 'Completed',
    pendingLabel = 'Upcoming',
  } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const type = useControlTypography('label')
  const { fontScale } = useWindowDimensions()
  const markerSize = isWeb
    ? '1.75rem'
    : Math.max(28, Math.ceil(type.token.lineHeight * fontScale) + 6)
  const entries = uniqueMilestones(props.entries)
  const total = entries.length
  const count = Math.min(total, Math.max(0, Math.floor(completed) || 0))
  const loading = props.loading && !props.error
  const format = numberFormat({}, props.locale ?? pageLanguage?.())
  const summary = `${format.format(count)} / ${format.format(total)}`
  return (
    <Milestones
      {...props}
      entries={entries}
      system={system}
      current={count}
      marker={(index) => (
        <View
          minWidth={markerSize}
          minHeight={markerSize}
          paddingInline={4}
          borderRadius={100}
          alignItems="center"
          justifyContent="center"
          borderWidth={index === count ? 2 : 1}
          borderColor={index <= count ? 'color' : 'color/25'}
          backgroundColor={index < count ? 'color' : 'transparent'}
        >
          {index < count ? (
            <ControlSymbol name="check" color="background" baseSize={18} />
          ) : (
            <Text {...type.text} color={index === count ? 'color' : 'color/70'}>
              {format.format(index + 1)}
            </Text>
          )}
        </View>
      )}
      describe={(index) =>
        index < count ? completedLabel : index === count ? currentLabel : pendingLabel
      }
    >
      {(total > 0 || loading) && (
        <View flexDirection="row" gap={12} alignItems="center">
          <View flex={1}>
            <Progress
              native={system}
              direction={direction}
              aria-label={label}
              testID={testID && testID + '-progress'}
              size="sm"
              value={loading ? null : count}
              max={total || 1}
              getValueLabel={() => summary}
              backgroundColor="color/15"
            >
              <Progress.Indicator />
            </Progress>
          </View>
          {!loading && (
            <Text {...type.text} color="color/70" direction="ltr" aria-hidden>
              {numericSequence(summary)}
            </Text>
          )}
        </View>
      )}
    </Milestones>
  )
}

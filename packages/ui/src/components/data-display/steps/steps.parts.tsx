'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Progress } from '../../feedback/progress/progress.skin'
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
      describe={(index) =>
        index < count ? completedLabel : index === count ? currentLabel : pendingLabel
      }
    >
      {(total > 0 || loading) && (
        <View gap={8}>
          {!loading && (
            <Text {...type.text} color="color" aria-hidden>
              {count < total
                ? `${currentLabel} · ${entries[count]!.title}  (${summary})`
                : `${completedLabel} · ${summary}`}
            </Text>
          )}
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
      )}
    </Milestones>
  )
}

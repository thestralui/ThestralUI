'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { View } from '../../../styling/types/native-view'
import { Milestones, uniqueMilestones } from '../steps/milestones'
import type { TimelineProps } from './timeline.types'

export function Timeline(props: TimelineProps) {
  const system = useLook(props.native)
  return (
    <Milestones
      {...props}
      system={system}
      entries={uniqueMilestones(props.entries)}
      marker={() => (
        <View backgroundColor="color/10" padding={4} borderRadius={16}>
          <View width={8} height={8} borderRadius={4} backgroundColor="color" />
        </View>
      )}
    />
  )
}

'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { Milestones, uniqueMilestones } from '../steps/milestones'
import type { TimelineProps } from './timeline.types'

export function Timeline(props: TimelineProps) {
  const system = useLook(props.native)
  return (
    <Milestones {...props} system={system} entries={uniqueMilestones(props.entries)} />
  )
}

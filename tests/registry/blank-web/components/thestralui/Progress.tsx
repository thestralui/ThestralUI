'use client'

// Styled Progress = the unstyled @thestralui/ui Progress behavior (the clip + the
// size-derived track height + the indeterminate/complete/loading state machine)
// + the default v2-look skin (theme background on the track and indicator, pill
// radius on the track). Single skin definition; the shadcn registry item is
// generated from this file.
import { type GetProps, styled, withStaticProperties } from 'thestralui/styling'

import {
  Progress as UiProgress,
  ProgressIndicator as UiProgressIndicator,
  type ProgressExtraProps,
} from 'thestralui/unstyled'

// Both paints and the saturated corner stay independent of the spacing scale.
const progressSkin = { track: 'background', fill: 'color', pill: 100_000 } as const

export const ProgressIndicator = styled(UiProgressIndicator, {
  displayName: 'ProgressIndicator',
  backgroundColor: progressSkin.fill,
})

const ProgressFrame = styled(UiProgress, {
  displayName: 'Progress',
  backgroundColor: progressSkin.track,
  borderRadius: progressSkin.pill,
})

export const Progress = withStaticProperties(ProgressFrame, {
  Indicator: ProgressIndicator,
})

export type ProgressProps = GetProps<typeof ProgressFrame> & ProgressExtraProps

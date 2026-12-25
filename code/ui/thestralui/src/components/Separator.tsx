'use client'

// Styled Separator = the unstyled @thestralui/ui Separator behavior (orientation +
// layout + the collapsed 1px rule, transparent by default) + the default v2-look
// skin (theme line color). Single skin definition; the shadcn registry item is
// generated from this file.
import { type GetProps, styled } from '@thestralui/core'
import { Separator as UiSeparator } from '@thestralui/separator'

export const Separator = styled(UiSeparator, {
  displayName: 'Separator',
  borderColor: 'color-10',
})

export type SeparatorProps = GetProps<typeof Separator>

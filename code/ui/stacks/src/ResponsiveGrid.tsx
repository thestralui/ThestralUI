'use client'

import { styled } from '@thestralui/core'
import type { ResponsiveGridProps } from './gridProps'
import { YStack } from './Stacks'

// Column sizing depends on consumer input, including values unknown during static extraction.
const WebGrid = styled(
  YStack,
  { display: 'grid', alignItems: 'stretch', alignContent: 'start' },
  { acceptsClassName: false }
)

export function ResponsiveGrid({
  minColumnWidth = 220,
  gap = 16,
  ...props
}: ResponsiveGridProps) {
  return (
    <WebGrid
      // Slotted hosts receive explicit styles but not frame defaults.
      display="grid"
      gridTemplateColumns={`repeat(auto-fill, minmax(min(100%, ${Math.max(1, minColumnWidth)}px), 1fr))`}
      {...props}
      gap={Math.max(0, gap)}
    />
  )
}

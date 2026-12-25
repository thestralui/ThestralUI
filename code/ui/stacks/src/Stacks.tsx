'use client'

import type { GetProps } from '@thestralui/core'
import type { YStack } from './YStack'

export { YStack } from './YStack'
export { XStack } from './XStack'
export { ZStack } from './ZStack'

export interface StackVariants {}

export type YStackProps = GetProps<typeof YStack>
export type XStackProps = YStackProps
export type ZStackProps = YStackProps

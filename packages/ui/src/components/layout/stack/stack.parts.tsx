'use client'

import type { GetProps } from '../../../styling/types/types'
import type { YStack } from './y-stack'

export { YStack } from './y-stack'
export { XStack } from './x-stack'
export { ZStack } from './z-stack'

export interface StackVariants {}

export type YStackProps = GetProps<typeof YStack>
export type XStackProps = YStackProps
export type ZStackProps = YStackProps

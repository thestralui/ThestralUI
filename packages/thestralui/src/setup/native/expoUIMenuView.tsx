'use client'

import { resolveMenuAsset } from './resolveMenuAsset'
import { createSwiftMenu } from '@thestralui/expo-ui/swift-menu'

export function createExpoUIMenuView(
  options: Parameters<typeof createSwiftMenu>[0]
): ReturnType<typeof createSwiftMenu> {
  return createSwiftMenu(options, resolveMenuAsset)
}

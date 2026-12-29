'use client'

import { resolveMenuAsset } from './resolveMenuAsset'
import { createSwiftMenu } from './swiftMenu'

export function createExpoUIMenuView(
  options: Parameters<typeof createSwiftMenu>[0]
): ReturnType<typeof createSwiftMenu> {
  return createSwiftMenu(options, resolveMenuAsset)
}

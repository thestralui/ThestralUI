import { execFileSync } from 'node:child_process'
import { by, device, element, expect as detoxExpect } from 'detox'
import { androidHierarchy, iosHierarchy } from '../../../support/scenarios/hierarchy'
import { runAdb } from './detox'

async function nativeViews(matcher: Detox.NativeMatcher) {
  const views = element(matcher)
  try {
    const attributes = await views.getAttributes()
    const matches = 'elements' in attributes ? attributes.elements : [attributes]
    return matches.filter(
      (view): view is Detox.IosElementAttributes => 'frame' in view && 'label' in view
    )
  } catch {
    await detoxExpect(views).not.toExist()
    return []
  }
}

function readSignedHierarchy() {
  return execFileSync(
    process.env.NATIVE_CROSS_PLATFORM_MAESTRO_BIN || 'maestro',
    ['--device', device.id, 'hierarchy', '--no-ansi'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }
  )
}

export function readDeviceHierarchy() {
  if (device.getPlatform() === 'android')
    return androidHierarchy(
      runAdb('exec-out', 'uiautomator', 'dump', '--compressed', '/dev/tty')
    )
  return iosHierarchy(readSignedHierarchy())
}

export async function readScenarioHierarchy(observeParagraphs: boolean) {
  if (!observeParagraphs || device.getPlatform() !== 'ios') return readDeviceHierarchy()
  // CLI startup can span a whole entrance animation. Correlate UIKit with the completed snapshot.
  const snapshot = readSignedHierarchy()
  return iosHierarchy(snapshot, {
    paragraphs: await nativeViews(by.type('RCTParagraphComponentView')),
    accessibleViews: await nativeViews(by.traits(['none'])),
  })
}

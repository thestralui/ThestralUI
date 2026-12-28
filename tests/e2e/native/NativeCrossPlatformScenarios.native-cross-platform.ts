import assert from 'node:assert/strict'
import { join } from 'node:path'
import { by, device, element, expect as detoxExpect, waitFor } from 'detox'
import { readScenarios, runScenario, type Target } from '../../support/scenarios/contract'
import { nativeTarget } from '../../support/scenarios/hierarchy'
import { readScenarioHierarchy } from './utils/nativeCrossPlatformHierarchy'

function androidHeading(name: string) {
  // The XML dump omits the Android heading flag. Read it on the matching native TextView.
  const text = by.text(name).and(by.type('android.widget.TextView'))
  // Detox owns its matcher class in the runner's realm, outside the Jest test environment.
  const NativeMatcher = text.constructor as new (call: object) => typeof text
  return text.and(
    new NativeMatcher({
      type: 'Invocation',
      value: {
        target: { type: 'Class', value: 'com.thestralui.thestraluitestapp.DetoxTest' },
        method: 'textHeading',
        args: [],
      },
    })
  )
}

// Detox's React Native label matcher excludes a parent when its caption has the same label.
// Match the actual UIKit trait first and read each accessible view's own label.
async function iosNamedTrait(
  trait: 'button' | 'adjustable' | 'selected' | 'none',
  name: string
) {
  const views = element(by.traits([trait]))
  let attributes: Awaited<ReturnType<typeof views.getAttributes>>
  try {
    attributes = await views.getAttributes()
  } catch (error) {
    if (trait !== 'selected') throw error
    await detoxExpect(views).not.toExist()
    return
  }
  const rows = 'elements' in attributes ? attributes.elements : [attributes]
  const indexes = rows.flatMap((view, index) => (view.label === name ? [index] : []))
  if (trait === 'selected' && indexes.length === 0) return
  assert.equal(indexes.length, 1, `expected one accessible iOS ${trait} named ${name}`)
  const control = views.atIndex(indexes[0])
  await detoxExpect(control).toHaveLabel(name)
  return control
}

for (const scenario of readScenarios(join(__dirname, '../../support/scenarios'))) {
  it(scenario.id, async () => {
    const platform = device.getPlatform()
    await device.launchApp({
      newInstance: true,
      launchArgs: {
        directUseCase: scenario.fixture,
        disableKeyboardController: true,
        detoxEnableSynchronization: 0,
      },
    })
    await waitFor(element(by.id('e2e-remount-count')))
      .toHaveText('0')
      .withTimeout(10000)
    async function lookup(target: Target) {
      const node = nativeTarget(
        platform,
        await readScenarioHierarchy(target.role === 'text'),
        target
      )
      let matcher = target.role === 'text' ? by.text(target.name) : by.label(node.label)
      if (platform === 'android' && target.heading) matcher = androidHeading(target.name)
      if (platform === 'android' && (target.role === 'button' || target.role === 'tab')) {
        // Espresso also matches the visible text inside the accessible action frame.
        matcher = matcher.and(by.type('android.view.ViewGroup'))
      }
      if (platform === 'ios' && ['button', 'slider', 'tab'].includes(target.role)) {
        const trait =
          target.role === 'button'
            ? 'button'
            : target.role === 'slider'
              ? 'adjustable'
              : 'none'
        const control = await iosNamedTrait(trait, node.label)
        assert(control)
        return { node, control }
      }
      return { node, control: element(matcher) }
    }
    await runScenario(
      scenario,
      async (target) => {
        if (target.role === 'text') {
          // A decorative copy can share the visible text. The OS tree below must expose exactly one.
          await waitFor(element(by.text(target.name)).atIndex(0))
            .toBeVisible()
            .withTimeout(10000)
        }
        const { node, control } = await lookup(target)
        if (target.role !== 'text' || (platform === 'android' && target.heading))
          await waitFor(control).toBeVisible().withTimeout(10000)
        if (platform === 'ios' && target.role === 'tab') {
          const selected = await iosNamedTrait('selected', node.label)
          return { ...node, selected: Boolean(selected) }
        }
        return node
      },
      async (target) => {
        const { control } = await lookup(target)
        await control.tap()
      },
      async (a, b) => {
        if (platform === 'android' && a.heading && b.role === 'text' && !b.heading) {
          await detoxExpect(element(androidHeading(b.name))).not.toExist()
        }
        const nodes = await readScenarioHierarchy(a.role === 'text' || b.role === 'text')
        return (
          nativeTarget(platform, nodes, a).index < nativeTarget(platform, nodes, b).index
        )
      }
    )
  })
}

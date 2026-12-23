import assert from 'node:assert/strict'
import { DOMParser } from '@xmldom/xmldom'
import type { Observed, Target } from './contract'

type Attributes = Record<string, string | boolean>
type MaestroNode = { attributes?: Attributes; children?: MaestroNode[] }

type IOSView = {
  label?: string
  className?: string
  frame?: { x: number; y: number; width: number; height: number }
}

type IOSNativeViews = { paragraphs: IOSView[]; accessibleViews: IOSView[] }

function nativeViewKey(view: IOSView) {
  if (!view.label || !view.frame) return
  // Maestro's iOS AXFrame adds single-precision coordinates before truncating each edge.
  const x = Math.fround(view.frame.x)
  const y = Math.fround(view.frame.y)
  const maxX = Math.fround(x + Math.fround(view.frame.width))
  const maxY = Math.fround(y + Math.fround(view.frame.height))
  const bounds = `[${Math.trunc(x)},${Math.trunc(y)}][${Math.trunc(maxX)},${Math.trunc(maxY)}]`
  return JSON.stringify([view.label, bounds])
}

export function iosHierarchy(output: string, native?: IOSNativeViews): Attributes[] {
  const root: MaestroNode = JSON.parse(output.trim().replace(/^None:\s*/, ''))
  const nodes: Attributes[] = []
  // Fabric paragraph views are UIKit containers. Their accessibilityElements
  // children own the spoken text. XCTest can project a label on the container too.
  const paragraphs = new Map<string, number>()
  for (const view of native?.paragraphs ?? []) {
    const key = nativeViewKey(view)
    if (key && view.className === 'RCTParagraphComponentView')
      paragraphs.set(key, (paragraphs.get(key) ?? 0) + 1)
  }
  const accessible = new Set(native?.accessibleViews.map(nativeViewKey))
  function walk(node: MaestroNode) {
    const attrs = node.attributes
    if (attrs) {
      const key = JSON.stringify([attrs.accessibilityText, attrs.bounds])
      const child = node.children?.length === 1 ? node.children[0].attributes : undefined
      // Correlate with the actual paragraph at this screen frame, and preserve
      // every directly accessible UIKit view and every child in OS reading order.
      const paragraph =
        paragraphs.get(key) === 1 &&
        !accessible.has(key) &&
        child &&
        [
          'accessibilityText',
          'text',
          'value',
          'resource-id',
          'bounds',
          'enabled',
          'selected',
          'focused',
          'checked',
          'hintText',
          'title',
        ].every((field) => child[field] === attrs[field])
      if (paragraph) paragraphs.delete(key)
      else nodes.push(attrs)
    }
    node.children?.forEach(walk)
  }
  walk(root)
  assert(nodes.length, 'empty iOS accessibility hierarchy')
  return nodes
}

export function androidHierarchy(output: string): Attributes[] {
  const start = output.indexOf('<?xml'),
    end = output.indexOf('</hierarchy>')
  assert(start >= 0 && end >= start, 'incomplete Android XML hierarchy')
  const xml = new DOMParser({
    errorHandler: {
      error: (message) => {
        throw Error(message)
      },
      fatalError: (message) => {
        throw Error(message)
      },
    },
  }).parseFromString(output.slice(start, end + 12), 'application/xml')
  assert.equal(xml.documentElement.nodeName, 'hierarchy')
  return Array.from(xml.getElementsByTagName('node'), (node) =>
    Object.fromEntries(Array.from(node.attributes, (attr) => [attr.name, attr.value]))
  )
}

export function nativeTarget(
  platform: 'ios' | 'android',
  nodes: Attributes[],
  target: Target
): Observed & { index: number; label: string } {
  const names = (n: Attributes) =>
    platform === 'android' ? [n['content-desc'], n.text] : [n.accessibilityText, n.text]
  const checkable = ['checkbox', 'radio', 'switch'].includes(target.role)
  const matches = nodes.filter((n) =>
    names(n).some(
      (name) =>
        name === target.name ||
        (target.role === 'button' && name === target.name + ', busy') ||
        (target.role === 'slider' &&
          typeof name === 'string' &&
          new RegExp(
            '^' + target.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ', [0-9]+%?$'
          ).test(name))
    )
  )
  assert.equal(matches.length, 1, 'expected one accessibility node named ' + target.name)
  const [node] = matches
  const index = nodes.indexOf(node)
  const label = String(names(node).find(Boolean))
  const flag = (key: string) =>
    node[key] === undefined ? undefined : String(node[key]) === 'true'
  const value = String(node.value ?? '')
  let checked: boolean | undefined
  if (platform === 'android') {
    const kind = {
      button: 'android.widget.Button',
      checkbox: 'android.widget.CheckBox',
      radio: 'android.widget.RadioButton',
      switch: 'android.widget.Switch',
      slider: 'android.widget.SeekBar',
      text: target.heading ? 'android.view.View' : 'android.widget.TextView',
      combobox: 'android.view.View',
      tab: 'android.view.View',
    }[target.role]
    assert.equal(node.class, kind, target.name + ' Android class')
    if (target.heading)
      assert.equal(node.text, target.name, 'heading must carry its text')
    if (checkable) {
      assert.equal(flag('checkable'), true, 'control must be checkable')
      assert(['true', 'false'].includes(String(node.checked)), 'missing checked state')
      checked = flag('checked')
    }
  } else if (target.role === 'checkbox' || target.role === 'radio') {
    const role = target.role === 'checkbox' ? 'checkbox' : 'radio button'
    assert(
      [role + ', checked', role + ', unchecked'].includes(value),
      'invalid iOS role or state: ' + value
    )
    checked = value.endsWith(', checked')
  } else if (target.role === 'switch') {
    assert(['0', '1'].includes(value), 'invalid iOS switch value')
    checked = value === '1'
  }
  assert(
    ['true', 'false'].includes(String(node.enabled)),
    'missing enabled state: ' + target.name
  )
  return {
    index,
    label,
    visible: flag('visible') !== false && flag('visible-to-user') !== false,
    disabled: !flag('enabled'),
    checked,
    selected: flag('selected'),
    busy:
      platform === 'android'
        ? label === target.name + ', busy'
        : value.split(', ').includes('busy'),
  }
}

export function assertAppearance(
  journey: string,
  scheme: string,
  scale: number,
  layout: string
) {
  assert(
    ['workspace-light', 'appearance-light', 'appearance-dark'].includes(journey),
    'unknown appearance journey'
  )
  assert.equal(scheme, journey.endsWith('-dark') ? 'dark' : 'light', 'app color scheme')
  assert(
    Number.isFinite(scale) &&
      (journey === 'workspace-light' ? Math.abs(scale - 1) < 0.01 : scale >= 2),
    'unexpected app font scale: ' + scale
  )
  assert.equal(layout, 'Complete description', 'truncated long description')
}

export function assertNamedField(platform: 'android' | 'ios', nodes: Attributes[]) {
  const inputs = nodes.filter((node) =>
    platform === 'android'
      ? node.class === 'android.widget.EditText' &&
        node['content-desc'] === 'Workspace name'
      : node['resource-id'] === 'native-cross-platform-field' &&
        node.accessibilityText === 'Workspace name'
  )
  assert.equal(inputs.length, 1, 'expected one control named by its sibling label')
  assert.equal(String(inputs[0].enabled), 'true', 'field must be enabled')
  if (platform === 'android')
    assert.equal(String(inputs[0].focused), 'true', 'field must own input focus')
}

import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import config from '../thestralui.config'
import type { SkinManifest } from '../src/components/registry-manifest'
import { manifest as Accordion } from '../src/components/Accordion.manifest'
import { manifest as AlertDialog } from '../src/components/AlertDialog.manifest'
import { manifest as Button } from '../src/components/Button.manifest'
import { manifest as Card } from '../src/components/Card.manifest'
import { manifest as Checkbox } from '../src/components/Checkbox.manifest'
import { manifest as Dialog } from '../src/components/Dialog.manifest'
import { manifest as Input } from '../src/components/Input.manifest'
import { manifest as Label } from '../src/components/Label.manifest'
import { manifest as ListItem } from '../src/components/ListItem.manifest'
import { manifest as Popover } from '../src/components/Popover.manifest'
import { manifest as Progress } from '../src/components/Progress.manifest'
import { manifest as RadioGroup } from '../src/components/RadioGroup.manifest'
import { manifest as Select } from '../src/components/Select.manifest'
import { manifest as Separator } from '../src/components/Separator.manifest'
import { manifest as Sheet } from '../src/components/Sheet.manifest'
import { manifest as Slider } from '../src/components/Slider.manifest'
import { manifest as Surface } from '../src/components/Surface.manifest'
import { manifest as Switch } from '../src/components/Switch.manifest'
import { manifest as Tabs } from '../src/components/Tabs.manifest'
import { manifest as Toast } from '../src/components/Toast.manifest'
import { manifest as ToggleGroup } from '../src/components/ToggleGroup.manifest'
import { manifest as facets } from '../src/components/facets.manifest'

// The registry loader discovers its skins by filename. Check each authored
// manifest against the same list before generating consumer files.
const skins: Record<string, SkinManifest> = {
  Accordion,
  AlertDialog,
  Button,
  Card,
  Checkbox,
  Dialog,
  Input,
  Label,
  ListItem,
  Popover,
  Progress,
  RadioGroup,
  Select,
  Separator,
  Sheet,
  Slider,
  Surface,
  Switch,
  Tabs,
  Toast,
  ToggleGroup,
  facets,
}

test('every registry skin has one manifest and a nonempty description', () => {
  const source = readdirSync(new URL('../src/components/', import.meta.url))
  const components = source
    .filter((file) => file.endsWith('.tsx') && file !== 'index.tsx')
    .map((file) => file.slice(0, -4))
  expect(Object.keys(skins).sort()).toEqual(components.sort())
  for (const [name, skin] of Object.entries(skins)) {
    expect(skin.description.trim(), name).not.toBe('')
    for (const list of [skin.categories, skin.tokens, skin.themes, skin.native]) {
      if (list) {
        expect(
          list.every((item) => item.length && item.trim() === item),
          name
        ).toBe(true)
        expect(new Set(list).size, name).toBe(list.length)
      }
    }
  }
})

test('the gallery config supplies every skin token in both schemes', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const theme = config.themes[scheme]
    for (const [name, skin] of Object.entries(skins)) {
      for (const token of skin.tokens ?? []) {
        expect(theme[token], `${name} requires ${token} in ${scheme}`).toBeDefined()
      }
    }
  }
})

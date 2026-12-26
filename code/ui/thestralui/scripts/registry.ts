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
export const skins: Record<string, SkinManifest> = {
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

// Print the resolved token values for reviewing changes to the skin catalog.
export function resolveSkinTokens(scheme: 'light' | 'dark') {
  const theme: Record<string, unknown> = config.themes[scheme]
  return Object.fromEntries(
    Object.entries(skins).map(([name, skin]) => [
      name,
      Object.fromEntries(
        (skin.tokens ?? []).map((token) => {
          const value = theme[token]
          if (value === undefined)
            throw Error(name + ' requires ' + token + ' in ' + scheme)
          return [token, value]
        })
      ),
    ])
  )
}

if (import.meta.main) {
  console.log(
    JSON.stringify(
      {
        light: resolveSkinTokens('light'),
        dark: resolveSkinTokens('dark'),
      },
      null,
      2
    )
  )
}

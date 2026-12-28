---
{
  "family": "chip",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Chip and TagGroup component contract

## Purpose

Chip toggles a named choice and can expose a separate remove action. TagGroup
lays out choices across lines and manages their selection and keyboard focus.
See the [component reference](../../../reference/components/chip/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Chip children | Optional | Supply an accessible name when the chip has no visible label. |
| Chip icon | Optional | The label occupies the selection button on its own. |
| Chip remove action | Optional | Providing a removal callback adds the labelled close button. |
| TagGroup children | Optional | An empty group has no choices. |

## States

| State | Scenario |
| --- | --- |
| tracks multiple choices and respects a controlled single value | [Web selection](../../../../code/ui/components-test/Chip.web.test.tsx) |
| roves in reading order across enabled chips in RTL | [Web navigation](../../../../code/ui/components-test/Chip.web.test.tsx) |
| keeps focus on a remaining chip after Delete and Backspace | [Web removal](../../../../code/ui/components-test/Chip.web.test.tsx) |
| exposes separate accessible native controls for selection and removal | [Native selection and removal](../../../../code/ui/components-test/Chip.native.test.tsx) |

## Tokens

The active theme supplies the surface, text and border colors. The size
variant uses the configured tokens for chip dimensions and spacing.

## API

TagGroup has two selection signatures. Omitting `type` or specifying
`"multiple"` uses an array of values. Specifying `"single"` uses one string,
with the empty string representing an empty selection.

- [Packed declaration table](props.generated.md)
- [Package API report](../../../../repo/ci/gates/api/reports/thestralui--chip.api)

## Evidence

- [Interactive topic filters](../../../../apps/docs-site/chip-example.tsx)
- [Web interactions](../../../../code/ui/components-test/Chip.web.test.tsx)
- [Native interactions](../../../../code/ui/components-test/Chip.native.test.tsx)

---
{
  "family": "toggle-group",
  "status": "draft",
  "since": "3.3.3",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# toggle-group component contract

## Purpose

Two-state buttons that can be toggled on or off

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/toggle-group/2.0.0.mdx).

### Native rendering

Pass `native` to use `UISegmentedControl` on iOS or a Material
`MaterialButtonToggleGroup` on Android for `type="single"`. With `type="multiple"`,
Android enables multiple selection on the same control. UIKit has no multi-select
segmented control, so iOS draws independently pressable segments in the iOS style.
Omit `native` to keep the authored buttons. Web keeps the authored buttons in both
modes. You can also scope the opt-in to `"ios"`, `"android"` or `['mobile']`.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |

## States

| State | Scenario |
| --- | --- |
| single mode: clicking toggle item should toggle active state | [ToggleGroup.test.tsx](../../code/test-app/tests/ToggleGroup.test.tsx) |
| ToggleGroup centres the paragraph | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/toggle-group.generated.md)

## Evidence

- Fixture — [ToggleGroupFixture.tsx](../../code/test-app/src/families/ToggleGroupFixture.tsx)
- Test — [ToggleGroup.test.tsx](../../code/test-app/tests/ToggleGroup.test.tsx)
- Fixture — [ToggleGroupDemoFixture.tsx](../../code/test-app/src/families/ToggleGroupDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

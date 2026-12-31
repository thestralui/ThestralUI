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

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/toggle-group/2.0.0.mdx).

### Native rendering

Pass `native` to use `UISegmentedControl` on iOS or a Material
`MaterialButtonToggleGroup` on Android for `type="single"`. With `type="multiple"`,
Android enables multiple selection on the same control. UIKit has no multi-select
segmented control, so iOS draws independently pressable segments in the iOS style.
Use `native={false}` to keep the authored buttons. Web keeps the authored buttons in both
modes. You can also scope the opt-in to `"ios"`, `"android"` or `['mobile']`.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |

## States

| State | Scenario |
| --- | --- |
| single mode: clicking toggle item should toggle active state | [ToggleGroup.test.tsx](../../../../tests/web/ToggleGroup.test.tsx) |
| ToggleGroup centres the paragraph | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ToggleGroupFixture.tsx](../../../../apps/harness/src/families/ToggleGroupFixture.tsx)
- Test — [ToggleGroup.test.tsx](../../../../tests/web/ToggleGroup.test.tsx)
- Fixture — [ToggleGroupDemoFixture.tsx](../../../../apps/harness/src/families/ToggleGroupDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

---
{
  "family": "select",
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

# select component contract

## Purpose

Show a menu of items that users can select from

### Native controls

`<Select native>` uses a UIKit pop-up button with a `UIMenu` on iOS, a Material
button with an anchored single-choice menu on Android, and an HTML select on
web. Use `native="mobile"` or a platform name to narrow that choice. Use
`native={false}` to keep the composable trigger, viewport and optional sheet.
Native menus read `Select.Item` children, including disabled options and
groups. Use `textValue` for non-text labels. Mobile multiple selection uses
native checkboxes because the system menus select a single value. Tap the
checkbox or its label to toggle an enabled choice.

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/select/3.0.0.mdx).

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Adapt` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Adapt element. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `FocusScope` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned FocusScope element. |
| `Group` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Group element. |
| `Icon` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Icon element. |
| `Indicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Indicator element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `ItemIndicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemIndicator element. |
| `ItemText` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemText element. |
| `Label` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Label element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Root` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Root element. |
| `ScrollDownButton` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ScrollDownButton element. |
| `ScrollUpButton` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ScrollUpButton element. |
| `Separator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Separator element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |
| `Value` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Value element. |
| `Viewport` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Viewport element. |

## States

| State | Scenario |
| --- | --- |
| renders the selected item label while closed | [Select.native.test.tsx](../../../../tests/components/Select.native.test.tsx) |
| hover, scroll and keyboard re-render only the items that change | [SelectRenderBudget.test.tsx](../../../../tests/web/SelectRenderBudget.test.tsx) |
| Select chooses a delivery time and reviews the booking | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [SelectFixture.tsx](../../../../apps/harness/src/families/SelectFixture.tsx)
- Test — [Select.native.test.tsx](../../../../tests/components/Select.native.test.tsx)
- Test — [SelectRenderBudget.test.tsx](../../../../tests/web/SelectRenderBudget.test.tsx)
- Fixture — [SelectDemoFixture.tsx](../../../../apps/harness/src/families/SelectDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

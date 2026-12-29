---
{
  "family": "menu",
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

# menu component contract

## Purpose

A selectable list in a popover with nested submenus

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/menu/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Arrow` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Arrow element. |
| `CheckboxItem` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned CheckboxItem element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Group` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Group element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `ItemIcon` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemIcon element. |
| `ItemImage` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemImage element. |
| `ItemIndicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemIndicator element. |
| `ItemSubtitle` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemSubtitle element. |
| `ItemTitle` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ItemTitle element. |
| `Label` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Label element. |
| `Portal` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Portal element. |
| `RadioGroup` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned RadioGroup element. |
| `RadioItem` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned RadioItem element. |
| `ScrollView` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ScrollView element. |
| `Separator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Separator element. |
| `Sub` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Sub element. |
| `SubContent` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned SubContent element. |
| `SubTrigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned SubTrigger element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |
| `TriggerGroup` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned TriggerGroup element. |

## States

| State | Scenario |
| --- | --- |
| should render the menu radio group case | [MenuRadioGroup.test.ts](../../../../tests/e2e/native/MenuRadioGroup.test.ts) |
| Menu opens the record commands | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [MenuRadioGroup.test.ts](../../../../tests/e2e/native/MenuRadioGroup.test.ts)
- Fixture — [MenuDemoFixture.tsx](../../../../apps/harness/src/families/MenuDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [NativePortalMenuFixture.tsx](../../../../apps/harness/src/families/NativePortalMenuFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

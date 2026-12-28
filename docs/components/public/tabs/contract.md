---
{
  "family": "tabs",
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

# tabs component contract

## Purpose

Use in pages to manage sub-pages

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/tabs/3.0.0.mdx).

### Native controls

Set `native` on `Tabs` to render a horizontal `Tabs.List` as a UIKit `UISegmentedControl` on iOS or a Material 3 `TabLayout` on Android. Apply width, margins and padding to `Tabs.List` to size the frame around the system control. Use text labels and put `onValueChange` on the root. `Tabs.Content` stays in React. Vertical lists, custom indicators, triggers without text, `asChild`, active styles or themes and per-tab interaction, layout or press handlers use the drawn list and warn in development. Web keeps its keyboard-navigable tab list.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Frame` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Frame element. |
| `List` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned List element. |
| `Tab` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Tab element. |

## States

| State | Scenario |
| --- | --- |
| should fire onInteraction when switching tabs | [TabsOnInteraction.test.ts](../../../../tests/e2e/native/TabsOnInteraction.test.ts) |
| Tabs reveals the dinner menu | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [TabsFixture.tsx](../../../../apps/harness/src/families/TabsFixture.tsx)
- Test — [TabsOnInteraction.test.ts](../../../../tests/e2e/native/TabsOnInteraction.test.ts)
- Fixture — [TabsDemoFixture.tsx](../../../../apps/harness/src/families/TabsDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

---
{
  "family": "collapsible",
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

# collapsible component contract

## Purpose

Public Collapsible bindings for thestralui.

### Native controls

Set `native` on `Collapsible` to use SwiftUI’s `DisclosureGroup` on iOS. Android has no system disclosure control, so the trigger uses a drawn Material 3 row with a ripple and an expand or collapse icon. React keeps the content and controls expansion.

Both rows grow as text wraps or system font size increases. Set `dir` to override the device’s reading direction. Mark any decorative chevron with `aria-hidden`. A custom graphic, a trigger without a text label, `asChild` or `onLongPress` uses the original React trigger and warns in development. Web keeps the drawn control.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/collapsible/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| points at the rendered content and is dropped while closed | [CollapsibleAria.web.test.tsx](../../code/ui/components-test/CollapsibleAria.web.test.tsx) |
| Collapsible hides delivery instructions | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/collapsible.generated.md)

## Evidence

- Test — [CollapsibleAria.web.test.tsx](../../code/ui/components-test/CollapsibleAria.web.test.tsx)
- Fixture — [CollapsibleDemoFixture.tsx](../../code/test-app/src/families/CollapsibleDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

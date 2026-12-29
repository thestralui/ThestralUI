---
{
  "family": "accordion",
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

# accordion component contract

## Purpose

A vertically stacked set of interactive headings with content

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/accordion/2.0.0.mdx).

### Native controls

Set `native` on a vertical `Accordion` to use SwiftUI’s `DisclosureGroup` on iOS. Android has no system disclosure control, so the trigger uses a drawn Material 3 row with a ripple and an expand or collapse icon. React keeps the content and the single or multiple selection state. The heading stays enabled when single selection prevents closing the open item.

Both rows grow as text wraps or system font size increases. Set `dir` to override the device’s reading direction. Use text in `Accordion.Trigger` and mark any decorative chevron with `aria-hidden`. Horizontal accordions, custom graphics, triggers without a text label, `asChild` and `onLongPress` use the original React controls and warn in development. If a trigger render function returns no label, the trigger keeps its usual skin. Web keeps the drawn accordion.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Header` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Header element. |
| `HeightAnimator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned HeightAnimator element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| accordion items only reference content that is mounted | [CollapsibleAria.web.test.tsx](../../../../tests/components/CollapsibleAria.web.test.tsx) |
| default-open item shows content, closed sibling sits below it (no overlap) | [Accordion.test.ts](../../../../tests/e2e/native/Accordion.test.ts) |
| Accordion opens directions for a museum visit | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [AccordionFixture.tsx](../../../../apps/harness/src/families/AccordionFixture.tsx)
- Test — [CollapsibleAria.web.test.tsx](../../../../tests/components/CollapsibleAria.web.test.tsx)
- Test — [Accordion.test.ts](../../../../tests/e2e/native/Accordion.test.ts)
- Fixture — [AccordionDemoFixture.tsx](../../../../apps/harness/src/families/AccordionDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

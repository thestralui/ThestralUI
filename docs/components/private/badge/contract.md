---
{
  "family": "badge",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Badge component contract

## Purpose

Use Badge for a short label, an item count, or an indicator attached to another element. The [reference and live example](../../../reference/components/badge/1.0.0.mdx) show each presentation.

Above 99, the visible count uses `overflowLabel`, which accepts the complete translated text and defaults to `99+`. The accessible name retains the exact count unless the caller supplies a label.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | A count supplies its own text. A dot displays only the indicator. In a SwiftUI list, `asChild` attaches the count to a `Text` or `Label` row. |

## States

| State | Scenario |
| --- | --- |
| updates the visible count at the overflow boundary and exposes the exact count | [Badge.web.test.tsx](../../../../code/ui/components-test/Badge.web.test.tsx) |
| localizes the overflow label and keeps the exact count accessible | [Badge.web.test.tsx](../../../../code/ui/components-test/Badge.web.test.tsx) |
| hides decorative dots and announces dots with direct or external names | [Badge.web.test.tsx](../../../../code/ui/components-test/Badge.web.test.tsx) |
| pins overlays to the logical start and end edges | [Badge.web.test.tsx](../../../../code/ui/components-test/Badge.web.test.tsx) |
| exposes the full native count and distinguishes named and decorative dots | [Badge.native.test.tsx](../../../../code/ui/components-test/Badge.native.test.tsx) |
| SwiftUI lists receive the badge on the original row and retain its modifiers | [Badge.native.test.tsx](../../../../code/ui/components-test/Badge.native.test.tsx) |
| resolves each appearance from its enclosing native theme | [Badge.native.test.tsx](../../../../code/ui/components-test/Badge.native.test.tsx) |
| sizes dots with the configured tokens and uses logical native overlay edges | [Badge.native.test.tsx](../../../../code/ui/components-test/Badge.native.test.tsx) |

## Tokens

The active theme supplies foreground, background and border colors. Size and space tokens control the pill and dot dimensions. Start and end follow the layout direction.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Badge fixture](../../../../apps/harness/src/families/BadgeFixture.tsx)
- [Web scenarios](../../../../code/ui/components-test/Badge.web.test.tsx)
- [Native scenarios](../../../../code/ui/components-test/Badge.native.test.tsx)

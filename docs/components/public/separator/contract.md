---
{
  "family": "separator",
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

# separator component contract

## Purpose

Create borders between components

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/separator/3.0.0.mdx).

### Native rendering

Set `native` for a one-physical-pixel UIKit rule using `UIColor.separator`, or pass `opaque` on iOS for `UIColor.opaqueSeparator`. Android uses a Material 3 `MaterialDivider` with the theme’s outline variant and thickness. Horizontal rules share the remaining space with siblings in a row. Set `vertical` to divide columns and give the parent a height.

A conditional orientation, custom child, `asChild` or Android `opaque` request warns in development and uses the drawn separator.

Use `native="ios"`, `native="android"`, `native="mobile"` or an array to request the platform look. Unselected mobile platforms use the styled control.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| separators expose their orientation on web | [Separator.test.tsx](../../../../tests/web/Separator.test.tsx) |
| Separator divides a ticket horizontally and the seat vertically | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [SeparatorFixture.tsx](../../../../apps/harness/src/families/SeparatorFixture.tsx)
- Test — [Separator.test.tsx](../../../../tests/web/Separator.test.tsx)
- Fixture — [SeparatorDemoFixture.tsx](../../../../apps/harness/src/families/SeparatorDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

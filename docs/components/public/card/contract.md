---
{
  "family": "card",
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

# card component contract

## Purpose

Sizable, themeable cards with a flexible API

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/card/3.0.0.mdx).

### Native rendering

Set `native` for an Android Material 3 `MaterialCardView`. Choose `variant="filled"` (the default), `"elevated"` or `"outlined"`. The Material theme supplies the shape, elevation and surface colors. React still lays out the children, including headers and footers.

UIKit has no card control. On iOS, `native` draws an inset-grouped section with the dynamic secondary grouped background and continuous corners. Outlined sections use the system separator and elevated sections add a shadow.

On web and the default drawn path, `variant` selects a filled surface, an outline in the theme border color or a shadow. Custom render targets and `asChild` warn in development when native rendering is requested on mobile and keep this drawn variant.

Use `native="ios"`, `native="android"`, `native="mobile"` or an array to request the platform look. Unselected mobile platforms use the styled control.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Background` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Background element. |
| `Footer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Footer element. |
| `Header` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Header element. |

## States

| State | Scenario |
| --- | --- |
| Card confirms a seat reservation | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [CardFixture.tsx](../../../../apps/harness/src/families/CardFixture.tsx)
- Fixture — [CardDemoFixture.tsx](../../../../apps/harness/src/families/CardDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

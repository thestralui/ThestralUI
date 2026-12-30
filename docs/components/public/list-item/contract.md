---
{
  "family": "list-item",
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

# list-item component contract

## Purpose

Display rows with titles, subtitles, and icons

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/list-item/3.0.0.mdx).

### Native rendering

Set `native` to use a UIKit table row with `UIListContentConfiguration` on iOS or a Material 3 row with headline and supporting text, ripple and divider on Android. Supply `title` or a text child, optional `subTitle`, and an optional `systemImage` such as `star`. An unavailable symbol warns in development and leaves the native row without an image. The `accessory` choices are `disclosure`, `detail`, `checkmark` and `none`. A checked row defaults to a checkmark. Set `separator={false}` to hide the divider.

The OS controls insets, fonts and highlights. The row grows with wrapped text and system font size. It follows the device’s reading direction unless you supply `dir`. Layout props apply to the outer frame, so padding insets the native row without changing its system text margins. Rich or additional children, custom React icons, the outlined variant, `asChild` and long-press handlers warn in development and use the drawn row. Use `onPress` for the native action.

Use `native="ios"`, `native="android"`, `native="mobile"` or an array to request the platform look. Unselected mobile platforms use the styled control.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Apply` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Apply element. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Frame` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Frame element. |
| `Icon` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Icon element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Subtitle` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Subtitle element. |
| `Text` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Text element. |
| `Title` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Title element. |

## States

| State | Scenario |
| --- | --- |
| passes root text styles and shorthands to wrapped text | [ListItem.native.test.tsx](../../../../tests/components/ListItem.native.test.tsx) |
| ListItem pairs each departure with its platform and time | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ListItemFixture.tsx](../../../../apps/harness/src/families/ListItemFixture.tsx)
- Test — [ListItem.native.test.tsx](../../../../tests/components/ListItem.native.test.tsx)
- Fixture — [ListItemDemoFixture.tsx](../../../../apps/harness/src/families/ListItemDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [ListItemSurfaceFixture.tsx](../../../../apps/harness/src/families/ListItemSurfaceFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

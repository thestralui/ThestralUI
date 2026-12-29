---
{
  "family": "kbd",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Kbd component contract

## Purpose

Use Kbd to identify a key or show the keys that make up a shortcut. It renders inline keyboard input on the web and a text host on iOS and Android. The consumer supplies keys in press order. The platform determines the modifier glyphs and spoken names.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Use the keys prop to supply a formatted shortcut. Omitting all content produces an empty key. |

## States

| State | Scenario |
| --- | --- |
| an Apple shortcut keeps its key order in RTL and exposes spoken modifier names | [Web](../../../../tests/components/Kbd.web.test.tsx) |
| iOS displays Command and forwards accessibility props to the native text | [iOS](../../../../tests/components/Kbd.native.test.tsx) |
| Android uses Control for the primary modifier on the native text host | [Android](../../../../tests/components/Kbd.android.test.tsx) |

## Tokens

The enclosing theme supplies foreground, background and border colors. Size variants select font size and logical padding from the configured type and spacing scales. Native text retains font scaling.

## API

[Packed declaration table](./props.generated.md) · [Private entry](../../../../packages/ui/src/components/typography/kbd/index.ts)

## Evidence

- [Reference and live example](../../../reference/components/kbd/1.0.0.mdx)
- [Visual matrix fixture](../../../../apps/harness/src/families/KbdFixture.tsx)
- [Web rendering and spoken output](../../../../tests/components/Kbd.web.test.tsx)
- [iOS rendering, accessibility and themes](../../../../tests/components/Kbd.native.test.tsx)
- [Android modifier selection](../../../../tests/components/Kbd.android.test.tsx)

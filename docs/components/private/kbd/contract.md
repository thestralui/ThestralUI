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
| an Apple shortcut keeps its key order in RTL and exposes spoken modifier names | [Web](../../../../code/ui/components-test/Kbd.web.test.tsx) |
| iOS displays Command and forwards accessibility props to the native text | [iOS](../../../../code/ui/components-test/Kbd.native.test.tsx) |
| Android uses Control for the primary modifier on the native text host | [Android](../../../../code/ui/components-test/Kbd.android.test.tsx) |

## Tokens

The enclosing theme supplies foreground, background and border colors. Size variants select font size and logical padding from the configured type and spacing scales. Native text retains font scaling.

## API

[Packed declaration table](./props.generated.md) · [Export signatures](../../../../repo/ci/gates/api/reports/thestralui--kbd.api)

## Evidence

- [Reference and live example](../../../reference/components/kbd/1.0.0.mdx)
- [Visual matrix fixture](../../../../apps/harness/src/families/KbdFixture.tsx)
- [Web rendering and spoken output](../../../../code/ui/components-test/Kbd.web.test.tsx)
- [iOS rendering, accessibility and themes](../../../../code/ui/components-test/Kbd.native.test.tsx)
- [Android modifier selection](../../../../code/ui/components-test/Kbd.android.test.tsx)

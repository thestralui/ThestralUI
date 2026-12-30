---
{
  "family": "button",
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

# button component contract

## Purpose

A pressable button with sizing, icons, and themes

### Native controls

`<Button native>` uses a configured `UIButton` on iOS and a Material 3
`MaterialButton` on Android. Use `native={false}` for the usual composable frame or
choose a platform with `native="ios"`, `native="android"` or `native="mobile"`.
Web continues to use an HTML button. On web, native symbol names are
omitted and the label remains. Use a React icon for a cross-platform image.
The system owns activation, disabled feedback and the button surface. A native button accepts one system image
and a text title. Pass `systemImage` when a custom React icon has no native
name. Without a mapping the text or accessible label remains the title.
The glass variant uses the system glass design where available, a standard
UIKit button on earlier designs, and a filled Material button on Android.

On web, `filled` uses the default fill, `tinted` uses a translucent background,
and `bordered` adds an outline to a transparent button. Both `plain` and `text`
have a transparent background. `destructive` uses the red fill. The `glass`
variant adds a backdrop blur where the browser supports it and keeps a
translucent fill otherwise.

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/button/3.0.0.mdx).

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:ButtonIcon`, `thestralui/button:ButtonIcon`, `thestralui/unstyled:ButtonIcon`. Other bindings accept an empty child list. |
| `Frame` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Frame element. |
| `Icon` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Icon element. |
| `Text` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Text element. |

## States

| State | Scenario |
| --- | --- |
| keeps flex direction for styled(Button) | [ButtonCustom.test.tsx](../../../../tests/web/ButtonCustom.test.tsx) |
| soft bar fills its row and keeps a regular label and hairline border | [ButtonSkin.test.tsx](../../../../tests/web/ButtonSkin.test.tsx) |
| keeps the red theme through the Button level | [ThemeLevels.test.ts](../../../../tests/e2e/native/ThemeLevels.test.ts) |
| Button saves an article for later | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ButtonFixture.tsx](../../../../apps/harness/src/families/ButtonFixture.tsx)
- Test — [button-soft.native.test.tsx](../../../../tests/components/button-soft.native.test.tsx)
- Test — [ButtonCustom.test.tsx](../../../../tests/web/ButtonCustom.test.tsx)
- Test — [ButtonSkin.test.tsx](../../../../tests/web/ButtonSkin.test.tsx)
- Test — [ThemeLevels.test.ts](../../../../tests/e2e/native/ThemeLevels.test.ts)
- Fixture — [ButtonDemoFixture.tsx](../../../../apps/harness/src/families/ButtonDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

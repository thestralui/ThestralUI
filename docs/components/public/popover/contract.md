---
{
  "family": "popover",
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

# popover component contract

## Purpose

Show content with a trigger in a floating pane

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/popover/3.0.0.mdx).

### Native presentation

`<Popover native>` presents the content in a UIKit popover on regular-width
iOS screens and adapts to a sheet at compact widths. Android presents a
Material 3 dialog window with a scrollable React body. Android uses the
system's centered dialog placement and scrim. `disableDismissable` locks
Back and outside taps. Web uses the responsive anchored panel or compact
sheet. Use `native={false}` for the styled Popover, or pass a platform name or array
to request the system presentation selectively.

On mobile, `Popover.Content` styles apply to the React body. The system
positions the window and manages focus. Custom focus, outside-interaction
and position animation props warn in development. Use `onOpenChange` for
dismissal requests or set `native={false}` to use the web event handlers.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:PopoverContextProvider`, `thestralui/popover:PopoverContextProvider`, `thestralui/unstyled:PopoverContextProvider`. Other bindings accept an empty child list. |
| `Adapt` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Adapt element. |
| `Anchor` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Anchor element. |
| `Arrow` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Arrow element. |
| `Close` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Close element. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `FocusScope` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned FocusScope element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `ScrollView` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ScrollView element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| simple popover opens and closes | [Popover.animated.test.tsx](../../../../tests/web/Popover.animated.test.tsx) |
| should open and close Popover | [NativePortal.test.ts](../../../../tests/e2e/native/NativePortal.test.ts) |
| Popover shows priority choices | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [PopoverFixture.tsx](../../../../apps/harness/src/families/PopoverFixture.tsx)
- Test — [Popover.animated.test.tsx](../../../../tests/web/Popover.animated.test.tsx)
- Test — [NativePortal.test.ts](../../../../tests/e2e/native/NativePortal.test.ts)
- Fixture — [PopoverDemoFixture.tsx](../../../../apps/harness/src/families/PopoverDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

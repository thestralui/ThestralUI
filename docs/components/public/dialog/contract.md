---
{
  "family": "dialog",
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

# dialog component contract

## Purpose

Show a modal with configurable layout and accessible actions

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/dialog/3.0.0.mdx).

### Native presentation

`<Dialog native>` hosts the React children of `Dialog.Content` in a UIKit page
sheet on compact iOS screens, a form sheet at regular widths, or a Material 3
dialog window on Android. Use `native="ios"`, `native="android"`, or a platform
array to opt in selectively. Other platforms use the styled Dialog. The system owns the dimming, motion, and window shape. Native dialogs are always modal and
warn in development if passed `modal={false}`.

`cancelable={false}` locks outside taps and system dismissal, including Android
Back. A close action still works. Controlled owners can decline a request by
keeping `open` true. Each nested dialog returns focus to its own trigger.

The window follows the content’s light or dark theme. Padding, gap, width,
background, borders and `style` apply inside the system bounds. Portals opened
in the content stay inside that window. The OS owns focus and dismissal.
The outer-frame variants `bordered` and `elevate`, transition props and web
focus or dismissal handlers warn in development. Use `native={false}` to customize
the outer frame or use `onOpenChange` for dismissal requests.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:DialogWarningProvider`, `thestralui/dialog:DialogWarningProvider`, `thestralui/unstyled:DialogWarningProvider`. Other bindings accept an empty child list. |
| `Adapt` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Adapt element. |
| `Close` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Close element. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Description` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Description element. |
| `FocusScope` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned FocusScope element. |
| `Overlay` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Overlay element. |
| `Portal` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Portal element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Title` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Title element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| live-publishes adapted Dialog prop updates without remounting content | [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts) |
| Dialog opens a collection editor | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [DialogFixture.tsx](../../../../apps/harness/src/families/DialogFixture.tsx)
- Test — [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts)
- Fixture — [DialogDemoFixture.tsx](../../../../apps/harness/src/families/DialogDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

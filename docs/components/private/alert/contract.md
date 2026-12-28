---
{
  "family": "alert",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Alert component contract

## Purpose

Show an inline message about the current task. Use the [live example](../../../reference/components/alert/1.0.0.mdx) to try the action and dismissal.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Title | Optional | The description can stand alone. |
| Description | Optional | The title can stand alone. |
| Icon | Optional | The message starts at the leading edge. |
| Action | Optional | The message has no action control. |
| Dismiss | Optional | The banner stays visible. Passing `onDismiss` adds a labeled button that hides the banner on activation. |

## States

| State | Scenario |
| --- | --- |
| updates the live message and lets the caller choose its urgency | [Alert.web.test.tsx](../../../../code/ui/components-test/Alert.web.test.tsx) |
| exposes the native announcement separately from the action and dismiss control | [Alert.native.test.tsx](../../../../code/ui/components-test/Alert.native.test.tsx) |
| keeps the action independent and dismisses without submitting the surrounding form | [Alert.web.test.tsx](../../../../code/ui/components-test/Alert.web.test.tsx) |

## Tokens

The active light or dark theme supplies the severity palette. The message and dismiss glyph use the palette foreground on its matching background. Size selects the body font size, spacing and corner radius. The leading icon and trailing dismiss control follow the layout direction.

## API

[Packed declaration table](props.generated.md) and [package export report](../../../../repo/ci/gates/api/reports/thestralui--alert.api).

## Evidence

- [Visual fixture](../../../../apps/harness/src/families/AlertFixture.tsx)
- [Interactive example](../../../../apps/docs-site/examples/alert.tsx)
- [Web roles and interaction](../../../../code/ui/components-test/Alert.web.test.tsx)
- [Native accessibility, contrast and layout](../../../../code/ui/components-test/Alert.native.test.tsx)
- [Android live region](../../../../code/ui/components-test/Alert.android.test.tsx)

---
{
  "family": "core",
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

# core component contract

## Purpose

`LayoutMeasurementController` lets a subtree pause layout measurements while its
children remain mounted. `ControlInput` connects a primitive to a platform input
on iOS and Android. On web it renders nothing, leaving the web control in charge.
The system components host platform controls inside a card or a layout frame.
The caller supplies the current selection, disclosure state and progress, and
handles changes from the native controls.

`SystemLabel` renders plain text with the platform's typography. `SystemShape`
draws a circle or rectangle. On iOS, `SystemTextPlaceholder` redacts one line
of text and `SystemEmpty` presents an empty state with optional actions on iOS 17
and later. Check the native capabilities before using these hosts. The empty
state reports the selected action's zero-based index to `onActivate`.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| LayoutMeasurementController children | Required | Supply the subtree to measure. |
| ControlInput children | None | Pass the component kind and its current value as props. |
| SystemCard and SystemControlFrame children | Optional | The container has no content. |
| SystemLabel text | Required | Pass a plain string. |
| SystemShape, SystemTextPlaceholder and SystemEmpty configuration | Required | Supply a circle flag, placeholder label or empty state title, respectively. |

## States

| State | Scenario |
| --- | --- |
| ControlInput leaves the web checkbox as the sole control when measurement is disabled | [CoreInput.test.tsx](../../../../tests/web/CoreInput.test.tsx) |
| core system controls preserve a nested checklist and forward native actions | [CoreSystemControls.native.test.tsx](../../../../tests/components/CoreSystemControls.native.test.tsx) |
| core system hosts forward label, shape, placeholder and empty state configuration | [CoreSystemControls.native.test.tsx](../../../../tests/components/CoreSystemControls.native.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [CoreInputFixture.tsx](../../../../apps/harness/src/families/CoreInputFixture.tsx)
- Test — [CoreInput.test.tsx](../../../../tests/web/CoreInput.test.tsx)
- Fixture — [CoreSystemControlsFixture.tsx](../../../../apps/harness/src/families/CoreSystemControlsFixture.tsx)
- Test — [CoreSystemControls.native.test.tsx](../../../../tests/components/CoreSystemControls.native.test.tsx)
- Fixture — [CoreProviderFixture.tsx](../../../../apps/harness/src/families/CoreProviderFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

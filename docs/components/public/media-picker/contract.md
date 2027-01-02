---
{
  "family": "media-picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# MediaPicker component contract

## Purpose

Select existing photos and videos and review one ordered list of attachments before submitting it. See the [reference and live example](../../../reference/components/media-picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `choose` | Optional | Browsers use the built-in file input. Phones report an unavailable chooser without an adapter. |

## States

| State | Scenario |
| --- | --- |
| shows accepted media and removes only the selected ID | [Selection and removal](../../../../tests/components/MediaPicker.web.test.tsx) |
| keeps the old Field value on denial or owner refusal | [Controlled form](../../../../tests/components/MediaPicker.web.test.tsx) |
| filters images and releases previews on replacement and removal | [Browser previews](../../../../tests/web/MediaPicker.test.tsx) |
| opens the system photo picker without clearing the previous video | [Phone selection](../../../../tests/e2e/native/MediaPicker.test.ts) |

## Tokens

The active theme supplies selection borders, text, buttons and focus indicators. The typography role controls the supporting text.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/media-picker.tsx)
- [Fixture](../../../../apps/harness/src/families/MediaPickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/MediaPickerCase.tsx)
- [Selection, removal and form values](../../../../tests/components/MediaPicker.web.test.tsx)
- [Browser filtering and preview cleanup](../../../../tests/web/MediaPicker.test.tsx)
- [Phone photo picker](../../../../tests/e2e/native/MediaPicker.test.ts)

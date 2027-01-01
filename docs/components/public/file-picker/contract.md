---
{
  "family": "file-picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# FilePicker component contract

## Purpose

Choose documents or drop files in a browser and submit one ordered attachment list through Field. See the [reference and live example](../../../reference/components/file-picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `choose` | Optional | Browsers use the built-in file input. Phones report an unavailable chooser without an adapter. |

## States

| State | Scenario |
| --- | --- |
| submits one ordered array and never publishes a refused replacement | [Controlled form](../../../../tests/components/FilePicker.web.test.tsx) |
| validates the whole selection in count, type and size order | [Selection limits](../../../../tests/components/FilePicker.web.test.tsx) |
| handles nested file drags and same-file keyboard selection | [Drag and keyboard access](../../../../tests/web/FilePicker.test.tsx) |
| opens the document chooser and keeps the selection on cancel | [Phone selection](../../../../tests/e2e/native/FilePicker.test.ts) |

## Tokens

The active theme supplies borders, focus outlines, text and button colors. The typography role controls the size of the supporting text.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/file-picker.tsx)
- [Fixture](../../../../apps/harness/src/families/FilePickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/FilePickerCase.tsx)
- [Selection limits and form values](../../../../tests/components/FilePicker.web.test.tsx)
- [Browser drops and keyboard selection](../../../../tests/web/FilePicker.test.tsx)
- [Phone document chooser](../../../../tests/e2e/native/FilePicker.test.ts)

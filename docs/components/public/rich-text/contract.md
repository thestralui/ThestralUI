---
{
  "family": "rich-text",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# RichTextEditor and RichTextViewer component contract

## Purpose

Edit and display formatted HTML on web, iPhone and Android. See the [reference and live example](../../../reference/components/rich-text/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Both controls take an HTML value. |

## States

| State | Scenario |
| --- | --- |
| renders only supported text and links from hostile markup in either viewer | [Component](../../../../tests/components/RichText.web.test.tsx) |
| submits only safe imported HTML and formats typed text in the drawn editor | [Phone](../../../../tests/e2e/native/RichText.test.ts) |
| formats a selection and follows keyboard undo and redo on a narrow screen | [Browser](../../../../tests/web/RichText.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/rich-text.tsx)
- [Fixture](../../../../apps/harness/src/families/RichTextFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/RichTextCase.tsx)
- [Component tests](../../../../tests/components/RichText.web.test.tsx)
- [Browser interaction](../../../../tests/web/RichText.test.tsx)
- [iOS clipboard test](../../../../packages/integrations/system-ui/expo-modules/tests/RichTextPasteTests.swift)
- [Android clipboard test](../../../../packages/integrations/system-ui/expo-modules/android/src/androidTest/java/ui/thestral/presentation/RichTextPasteTest.kt)
- [Phone flow](../../../../tests/e2e/native/RichText.test.ts)

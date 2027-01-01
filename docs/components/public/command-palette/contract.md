---
{
  "family": "command-palette",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# CommandPalette component contract

## Purpose

Find and run a screen action from a searchable dialog. See the [reference and live example](../../../reference/components/command-palette/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own children. |

## States

| State | Scenario |
| --- | --- |
| runs an enabled command once after focus returns and allows a repeat | [Component](../../../../tests/components/CommandPalette.web.test.tsx) |
| opens by shortcut and repeats a keyboard command after returning focus | [Browser](../../../../tests/web/CommandPalette.test.tsx) |
| runs commands in an inline search inside both dialogs | [Phone](../../../../tests/e2e/native/CommandPalette.test.ts) |

## Tokens

Dialog surface and button tokens follow the active theme. Search results use the same text and focus treatments as Combobox.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/command-palette.tsx)
- [Fixture](../../../../apps/harness/src/families/CommandPaletteFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/CommandPaletteCase.tsx)
- [Component behavior](../../../../tests/components/CommandPalette.web.test.tsx)
- [Phone behavior](../../../../tests/e2e/native/CommandPalette.test.ts)
- [Browser behavior](../../../../tests/web/CommandPalette.test.tsx)

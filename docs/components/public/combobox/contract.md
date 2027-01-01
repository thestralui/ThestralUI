---
{
  "family": "combobox",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Combobox component contract

## Purpose

Search a list and choose one value or several ordered values. See the [reference and live example](../../../reference/components/combobox/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own children. |

## States

| State | Scenario |
| --- | --- |
| selects duplicate labels by ID, skips disabled rows and submits no query | [Component](../../../../tests/components/Combobox.web.test.tsx) |
| distinguishes duplicate labels, preserves composition and dismisses without selection | [Browser](../../../../tests/web/Combobox.test.tsx) |
| searches a drawn sheet and removes a system token | [Phone](../../../../tests/e2e/native/Combobox.test.ts) |

## Tokens

The active result uses a focus outline. The theme supplies surface, text and disabled colors. Result heights grow with the selected typography.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/combobox.tsx)
- [Fixture](../../../../apps/harness/src/families/ComboboxFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/ComboboxCase.tsx)
- [Component behavior](../../../../tests/components/Combobox.web.test.tsx)
- [Phone behavior](../../../../tests/e2e/native/Combobox.test.ts)
- [Browser behavior](../../../../tests/web/Combobox.test.tsx)

---
{
  "family": "signature-pad",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# SignaturePad component contract

## Purpose

Collect normalized ink strokes or a typed name as one Field value. See the
[reference and live example](../../../reference/components/signature-pad/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control provides its own tools, capture area and editor. |

## States

| State | Scenario |
| --- | --- |
| accepts physical coordinates in RTL, ignores cancellation and undoes to null | [Ink](../../../../tests/components/SignaturePad.web.test.tsx) |
| the typed method submits a discriminated value and requires confirmation to discard | [Form](../../../../tests/components/SignaturePad.web.test.tsx) |
| lost capture discards the preview and leaves the page scrollable | [Web](../../../../tests/web/SignaturePad.test.tsx) |
| captures finger strokes in both looks and submits a typed alternative | [Devices](../../../../tests/e2e/native/SignaturePad.test.ts) |

## Tokens

The active theme supplies the label, editor, controls and messages. The paper stays
white with dark ink and a visible border in both color schemes.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/signature-pad.tsx)
- [Fixture](../../../../apps/harness/src/families/SignaturePadFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/SignaturePadCase.tsx)
- [Value and limit tests](../../../../tests/components/SignaturePad.web.test.tsx)
- [Pointer and keyboard tests](../../../../tests/web/SignaturePad.test.tsx)
- [Phone capture and typing](../../../../tests/e2e/native/SignaturePad.test.ts)

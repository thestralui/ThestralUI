---
{
  "family": "qr-code",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# QRCode component contract

## Purpose

Encode a string locally and show it as a labelled, scannable image. Keep a second way to use the information available in every state. See the [reference and live example](../../../reference/components/qr-code/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `alternative` | Required | Supply a reference, link or other way to complete the task without scanning. |

## States

| State | Scenario |
| --- | --- |
| keeps the quiet zone and exact payload for all correction levels | [Encoding](../../../../tests/components/QRCode.web.test.tsx) |
| suppresses stale symbols and preserves the alternative | [Loading, empty and error states](../../../../tests/components/QRCode.web.test.tsx) |
| renders a crisp plate in both looks and directions | [Browser layout](../../../../tests/web/QRCode.test.tsx) |
| shows both symbols and their alternatives | [Phone display](../../../../tests/e2e/native/QRCode.test.ts) |

## Tokens

The theme supplies text color and typography. The symbol retains a dark pattern, an opaque white plate and a four-module quiet zone in both looks.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/qr-code.tsx)
- [Fixture](../../../../apps/harness/src/families/QRCodeFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/QRCodeCase.tsx)
- [Encoding and states](../../../../tests/components/QRCode.web.test.tsx)
- [Browser alignment](../../../../tests/web/QRCode.test.tsx)
- [Phone display](../../../../tests/e2e/native/QRCode.test.ts)

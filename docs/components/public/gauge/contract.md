---
{
  "family": "gauge",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Gauge component contract

## Purpose

Show bounded measurements individually or in a vertical group. See the [reference and live example](../../../reference/components/gauge/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Gauge renders the content supplied through its props. |

## States

| State | Scenario |
| --- | --- |
| clamps both meter looks, localizes percentages and rejects unavailable readings | [Component](../../../../tests/components/AdaptiveGauge.web.test.tsx) |
| shows the drawn and system meters with independently named readings | [Phone](../../../../tests/e2e/native/Gauge.test.ts) |
| exposes bounded meters, logical fill and high contrast tracks | [Browser](../../../../tests/web/Gauge.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/gauge.tsx)
- [Fixture](../../../../apps/harness/src/families/GaugeFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/GaugeCase.tsx)
- [Component tests](../../../../tests/components/AdaptiveGauge.web.test.tsx)
- [Browser interaction](../../../../tests/web/Gauge.test.tsx)
- [Phone flow](../../../../tests/e2e/native/Gauge.test.ts)

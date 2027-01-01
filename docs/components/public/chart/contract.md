---
{
  "family": "chart",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Chart component contract

## Purpose

Compare values in one ordered series with a chart and a data table. See the [reference and live example](../../../reference/components/chart/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Chart renders the content supplied through its props. |

## States

| State | Scenario |
| --- | --- |
| all marks share the localized accessible data and keep categories in reading order | [Component](../../../../tests/components/AdaptiveChart.web.test.tsx) |
| inspects the drawn series and opens the data disclosure | [Phone](../../../../tests/e2e/native/Chart.test.ts) |
| inspects RTL points by touch and keyboard and discloses the complete series | [Browser](../../../../tests/web/Chart.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/chart.tsx)
- [Fixture](../../../../apps/harness/src/families/ChartFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/ChartCase.tsx)
- [Component tests](../../../../tests/components/AdaptiveChart.web.test.tsx)
- [Browser interaction](../../../../tests/web/Chart.test.tsx)
- [Phone flow](../../../../tests/e2e/native/Chart.test.ts)

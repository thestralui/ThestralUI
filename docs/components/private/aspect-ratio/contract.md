---
{
  "family": "aspect-ratio",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# AspectRatio component contract

## Purpose

Reserve space for media using its width divided by its height. The frame follows its available width, including before an image loads. See the [reference and live example](../../../reference/components/aspect-ratio/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | The empty frame reserves the same space. |

## States

| State | Scenario |
| --- | --- |
| AspectRatio resizes the image in RTL using CSS | [Browser layout](../../../../tests/web/AspectRatio.test.tsx) |
| AspectRatio resizes the image in RTL using padding fallback | [Browser fallback](../../../../tests/web/AspectRatio.test.tsx) |
| uses square geometry for missing and invalid ratios | [Native layout](../../../../code/ui/components-test/AspectRatio.native.test.tsx) |

## Tokens

The size variant resolves a width from the configured size scale. The frame uses the active theme’s background, including within a nested theme.

## API

[Packed declaration table](props.generated.md) and [entry signatures](../../../../repo/ci/gates/api/reports/thestralui--aspect-ratio.api).

## Evidence

- [Live example](../../../../apps/docs-site/examples/aspect-ratio.tsx)
- [Web accessibility](../../../../code/ui/components-test/AspectRatio.web.test.tsx)
- [Native layout and accessibility](../../../../code/ui/components-test/AspectRatio.native.test.tsx)
- [Visual fixture](../../../../apps/harness/src/families/AspectRatioFixture.tsx)
- [Browser layout](../../../../tests/web/AspectRatio.test.tsx)
- [Packed size measurement](../../../../tests/perf/web/private-size-bands.json)

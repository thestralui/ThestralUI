---
{
  "family": "color-picker",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# ColorPicker component contract

## Purpose

Choose an opaque sRGB color by swatch, hexadecimal code or RGB channels. See the [reference and live example](../../../reference/components/color-picker/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own editors and labels. |

## States

| State | Scenario |
| --- | --- |
| a refused color leaves the lowercase owner value in Form | [Component](../../../../tests/components/ColorPicker.web.test.tsx) |
| invalid external colors open with a black repair draft | [Component](../../../../tests/components/ColorPicker.web.test.tsx) |
| the preview survives malformed paste and applies one opaque color | [Browser](../../../../tests/web/ColorPicker.test.tsx) |
| slider keys update the draft and Escape restores the original color | [Browser](../../../../tests/web/ColorPicker.test.tsx) |
| cancels a draft and applies an uppercase hex edit once | [Phone](../../../../tests/e2e/native/ColorPicker.test.ts) |

## Tokens

The active theme provides the background, foreground, border and focus outline. The typography role supplies text metrics.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/color-picker.tsx)
- [Fixture](../../../../apps/harness/src/families/ColorPickerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/ColorPickerCase.tsx)
- [Values and form submission](../../../../tests/components/ColorPicker.web.test.tsx)
- [Browser interaction](../../../../tests/web/ColorPicker.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/ColorPicker.test.ts)

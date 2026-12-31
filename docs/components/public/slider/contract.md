---
{
  "family": "slider",
  "status": "draft",
  "since": "3.3.3",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# slider component contract

## Purpose

Drag to set values, vertically or horizontally

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/slider/3.0.0.mdx).

### Native rendering

Pass `native` to use a UIKit `UISlider` on iOS or a Material `Slider` on Android.
With two or more values, Android uses a single Material `RangeSlider`. UIKit has no
multiple-thumb slider, so iOS draws a system-style track with individually adjustable
thumbs. Use `native={false}` to compose your own track and thumbs. Web keeps that composition.
Use `native="ios"`, `native="android"` or `native={['mobile']}` to target platforms.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Thumb` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Thumb element. |
| `Track` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Track element. |
| `TrackActive` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned TrackActive element. |

## States

| State | Scenario |
| --- | --- |
| slider values participate in form submission | [SliderForm.test.tsx](../../../../tests/web/SliderForm.test.tsx) |
| Slider raises the volume by a keyboard step | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [SliderFixture.tsx](../../../../apps/harness/src/families/SliderFixture.tsx)
- Test — [SliderForm.test.tsx](../../../../tests/web/SliderForm.test.tsx)
- Fixture — [SliderDemoFixture.tsx](../../../../apps/harness/src/families/SliderDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Test — [SliderStyled.test.tsx](../../../../tests/web/SliderStyled.test.tsx)

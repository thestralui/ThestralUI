---
{
  "family": "progress",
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

# progress component contract

## Purpose

Show percent completion with a progress bar

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/progress/3.0.0.mdx).

### Native rendering

Use `<Progress native value={60} />` for UIKit’s `UIProgressView` on iOS and Material 3’s `LinearProgressIndicator` on Android. The track fills the available width inside the frame’s padding, including in cards narrower than 180 points. Set width, margins and flex on `Progress` to position that frame. On iOS, the track sits in a 24-point accessibility frame. Both platforms use their theme’s colors. Pass theme tokens or literal colors to `tintColor` and `trackColor` to override them.

Omit `value` or pass `null` for an indeterminate bar. UIKit has no indeterminate flag, so a filled system segment travels along the native track and rests in the center with Reduce Motion. Android runs its built-in indeterminate animation. The OS owns thickness and motion. A plain `Progress.Indicator` is optional. Indicator props, custom children and `asChild` warn in development and use the drawn bar.

Use `native="ios"`, `native="android"`, `native="mobile"` or an array to request the platform look. Unselected mobile platforms use the styled control.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Indicator` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Indicator element. |

## States

| State | Scenario |
| --- | --- |
| indicator never flashes to full while loading | [Progress.animated.test.tsx](../../../../tests/web/Progress.animated.test.tsx) |
| Progress advances the course by one lesson | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ProgressFirstPaint.tsx](../../../../apps/harness/src/usecases/ProgressFirstPaint.tsx)
- Test — [Progress.animated.test.tsx](../../../../tests/web/Progress.animated.test.tsx)
- Fixture — [ProgressDemoFixture.tsx](../../../../apps/harness/src/families/ProgressDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

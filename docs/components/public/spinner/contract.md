---
{
  "family": "spinner",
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

# spinner component contract

## Purpose

Render a loading indicator

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/spinner/2.0.0.mdx).

### Native behavior

Spinner already uses a system control on mobile, with no `native` prop required. ActivityIndicator hosts UIActivityIndicatorView on iOS and an indeterminate ProgressBar on Android. The same indicator stays mounted with reduced motion enabled so the system controls its animation. The web SVG stops turning under reduced motion.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| custom color tokens are applied to spinners | [SpinnerCustomColors.test.tsx](../../../../tests/web/SpinnerCustomColors.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [SpinnerFixture.tsx](../../../../apps/harness/src/families/SpinnerFixture.tsx)
- Test — [SpinnerCustomColors.test.tsx](../../../../tests/web/SpinnerCustomColors.test.tsx)

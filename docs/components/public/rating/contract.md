---
{
  "family": "rating",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Rating component contract

## Purpose

Choose a whole or half star score. Clearing the score leaves the field empty.
See the [reference and live example](../../../reference/components/rating/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Rating provides the stars, score and actions. |

## States

| State | Scenario |
| --- | --- |
| arrow keys and endpoints select half stars in both looks | [Keyboard](../../../../tests/web/Rating.test.tsx) |
| clearing a required rating shows the field error until the next selection | [Validation](../../../../tests/web/Rating.test.tsx) |
| Arabic digits and logical arrows fit a narrow row | [Direction](../../../../tests/web/Rating.test.tsx) |
| adjusts both looks, clears a score and selects half a star from the RTL edge | [Phone gestures](../../../../tests/e2e/native/Rating.test.ts) |

## Tokens

The active theme supplies the star color, text and focus outline. The typography
role sets the score text. Android uses the system rating widget in the native look.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/rating.tsx)
- [Fixture](../../../../apps/harness/src/families/RatingFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/RatingCase.tsx)
- [Controlled values and forms](../../../../tests/components/Rating.web.test.tsx)
- [Browser keyboard and layout](../../../../tests/web/Rating.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/Rating.test.ts)

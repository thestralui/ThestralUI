---
{
  "family": "image",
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

# image component contract

## Purpose

A lightweight cross-platform Image with ThestralUI style props

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/image/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Image: borderRadius token resolves to same value as View | [ImageTokenStyle.test.tsx](../../code/test-app/tests/ImageTokenStyle.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/image.generated.md)

## Evidence

- Fixture — [ImageFixture.tsx](../../code/test-app/src/families/ImageFixture.tsx)
- Test — [ImageTokenStyle.test.tsx](../../code/test-app/tests/ImageTokenStyle.test.tsx)

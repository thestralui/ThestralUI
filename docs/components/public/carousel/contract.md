---
{
  "family": "carousel",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Carousel component contract

## Purpose

Show one full-width page at a time with swipe, keyboard and button navigation. See the [reference and live example](../../../reference/components/carousel/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `renderItem` | Required | Each page needs content supplied by the caller. |

## States

| State | Scenario |
| --- | --- |
| preserves the selected key across reordering and ignores duplicate keys | [Item identity](../../../../tests/components/Carousel.web.test.tsx) |
| restores a refused movement and blocks stale navigation | [Controlled navigation](../../../../tests/components/Carousel.web.test.tsx) |
| settles a scroll and keeps arrow keys inside editors | [Scrolling and focus](../../../../tests/web/Carousel.test.tsx) |
| turns pages in both looks | [Phone navigation](../../../../tests/e2e/native/Carousel.test.ts) |

## Tokens

Navigation buttons, focus indicators and the page counter use the active theme. The caller styles the content of each page.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/carousel.tsx)
- [Fixture](../../../../apps/harness/src/families/CarouselFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/CarouselCase.tsx)
- [Item identity and controlled navigation](../../../../tests/components/Carousel.web.test.tsx)
- [Browser scrolling and keyboard](../../../../tests/web/Carousel.test.tsx)
- [Phone navigation](../../../../tests/e2e/native/Carousel.test.ts)

---
{
  "family": "skeleton",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Skeleton component contract

## Purpose

Reserve the shape of pending content and identify the loading region to assistive technology. The [reference and live example](../../../reference/components/skeleton/1.0.0.mdx) show how to replace it when content arrives.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Skeleton draws its own placeholder rows and highlight. The parent renders the loaded content. |

## States

| State | Scenario |
| --- | --- |
| a multiline placeholder exposes one named, busy loading indicator | [Web accessibility test](../../../../code/ui/components-test/Skeleton.web.test.tsx) |
| native text placeholders form a single accessible, busy progress indicator | [Native accessibility test](../../../../code/ui/components-test/Skeleton.native.test.tsx) |
| native shimmer travel follows the measured width and reading direction in points | [Native direction test](../../../../code/ui/components-test/Skeleton.native.test.tsx) |
| native Reduce Motion removes the shimmer and preserves the loading surface | [Native motion test](../../../../code/ui/components-test/Skeleton.native.test.tsx) |
| text lines sweep across the surface and follow live motion preferences | [Browser motion test](../../../../tests/web/Skeleton.animated.test.tsx) |

## Tokens

The active theme provides the surface and highlight colors. Size tokens control the line height, rectangle height and circle diameter. Radius and spacing tokens shape and separate rows.

## API

- [Packed declaration table](props.generated.md)
- [Export signatures](../../../../repo/ci/gates/api/reports/thestralui--skeleton.api)

## Evidence

- [Article summary demo](../../../../apps/docs-site/skeleton-demo.tsx)
- [Web tests](../../../../code/ui/components-test/Skeleton.web.test.tsx)
- [Native tests](../../../../code/ui/components-test/Skeleton.native.test.tsx)
- [Animated browser test](../../../../tests/web/Skeleton.animated.test.tsx)

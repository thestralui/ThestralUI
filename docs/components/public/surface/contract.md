---
{
  "family": "surface",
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

# surface component contract

## Purpose

A panel, well, and toolbar primitive built from facets and theme levels

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/surface/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Surface: nothing on by default, facets opt-in, level re-binds the theme | [Surface.test.tsx](../../../../tests/web/Surface.test.tsx) |
| Surface selects express delivery | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [Surface.test.tsx](../../../../tests/web/Surface.test.tsx)
- Fixture — [SurfaceDemoFixture.tsx](../../../../apps/harness/src/families/SurfaceDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [ListItemSurfaceFixture.tsx](../../../../apps/harness/src/families/ListItemSurfaceFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

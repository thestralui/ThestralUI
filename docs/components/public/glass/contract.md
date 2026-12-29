---
{
  "family": "glass",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# glass component contract

## Purpose

Glass uses the platform material. Same-style mode can draw a tinted blur or
a solid accessible surface. Missing required native modules fail explicitly.

Usage and composition examples appear in [1.0.0.mdx](../../../reference/components/glass/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Liquid Glass renders the native GlassView with token-resolved props | [Glass.native.test.tsx](../../../../tests/components/Glass.native.test.tsx) |
| same-style draws expo-blur with a token tint layer | [Glass.native.test.tsx](../../../../tests/components/Glass.native.test.tsx) |
| a missing required glass module fails before rendering a substitute | [Glass.native.test.tsx](../../../../tests/components/Glass.native.test.tsx) |
| UIKit owns transparency changes without replacing the glass or its children | [Glass.native.test.tsx](../../../../tests/components/Glass.native.test.tsx) |
| web Glass blurs the backdrop and tints it with the surface token | [Glass.web.test.tsx](../../../../tests/components/Glass.web.test.tsx) |
| prefers-reduced-transparency renders the solid surface and follows changes | [Glass.web.test.tsx](../../../../tests/components/Glass.web.test.tsx) |
| browsers without backdrop-filter get the solid surface | [Glass.web.test.tsx](../../../../tests/components/Glass.web.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [GlassFixture.tsx](../../../../apps/harness/src/families/GlassFixture.tsx)
- Test — [Glass.native.test.tsx](../../../../tests/components/Glass.native.test.tsx)
- Test — [Glass.web.test.tsx](../../../../tests/components/Glass.web.test.tsx)
- Fixture — [GlassSystemInputsFixture.tsx](../../../../apps/harness/src/families/GlassSystemInputsFixture.tsx)
- Test — [InteractionMenu.web.test.tsx](../../../../tests/components/InteractionMenu.web.test.tsx)
- Test — [PageIndicator.web.test.tsx](../../../../tests/components/PageIndicator.web.test.tsx)
- Test — [SystemInputs.web.test.tsx](../../../../tests/components/SystemInputs.web.test.tsx)
- Fixture — [GlassActionsFixture.tsx](../../../../apps/harness/src/families/GlassActionsFixture.tsx)
- Fixture — [GlassTripFixture.tsx](../../../../apps/harness/src/families/GlassTripFixture.tsx)
- Test — [GlassFamilies.test.tsx](../../../../tests/web/GlassFamilies.test.tsx)
- Test — [SystemInputs.native.test.tsx](../../../../tests/components/SystemInputs.native.test.tsx)
- Fixture — [GlassReadingsFixture.tsx](../../../../apps/harness/src/families/GlassReadingsFixture.tsx)
- Test — [WebAppearance.test.tsx](../../../../tests/web/WebAppearance.test.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

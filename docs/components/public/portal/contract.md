---
{
  "family": "portal",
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

# portal component contract

## Purpose

Send items to other areas of the tree

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/portal/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:PortalProvider`, `thestralui/unstyled:PortalProvider`, `thestralui/unstyled:PortalProvider`. Other bindings accept an empty child list. |

## States

| State | Scenario |
| --- | --- |
| clamps an out-of-range zIndex instead of letting it wrap negative | [Portal.native.test.tsx](../../../../tests/components/Portal.native.test.tsx) |
| Portal pins the notice to the screen | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [Portal.native.test.tsx](../../../../tests/components/Portal.native.test.tsx)
- Fixture — [PortalDemoFixture.tsx](../../../../apps/harness/src/families/PortalDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [NativePortalMenuFixture.tsx](../../../../apps/harness/src/families/NativePortalMenuFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

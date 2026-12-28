---
{
  "family": "avatar",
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

# avatar component contract

## Purpose

Display images at a fixed size with a fallback while loading

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/avatar/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Fallback` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Fallback element. |
| `Image` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Image element. |

## States

| State | Scenario |
| --- | --- |
| fills the frame for a numeric size (not the size-token value) | [Avatar.web.test.tsx](../../../../code/ui/components-test/Avatar.web.test.tsx) |
| Avatar falls back to initials without a logo | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [AvatarFixture.tsx](../../../../apps/harness/src/families/AvatarFixture.tsx)
- Test — [Avatar.web.test.tsx](../../../../code/ui/components-test/Avatar.web.test.tsx)
- Fixture — [AvatarDemoFixture.tsx](../../../../apps/harness/src/families/AvatarDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

---
{
  "family": "group",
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

# group component contract

## Purpose

Arrange controls in horizontal or vertical groups

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/group/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |

## States

| State | Scenario |
| --- | --- |
| XGroup lays out items horizontally and YGroup lays them out vertically | [ToggleGroupXGroup.test.tsx](../../code/test-app/tests/ToggleGroupXGroup.test.tsx) |
| Group adds a seat to the reservation | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/group.generated.md)

## Evidence

- Fixture — [GroupFixture.tsx](../../code/test-app/src/families/GroupFixture.tsx)
- Test — [ToggleGroupXGroup.test.tsx](../../code/test-app/tests/ToggleGroupXGroup.test.tsx)
- Fixture — [GroupDemoFixture.tsx](../../code/test-app/src/families/GroupDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

---
{
  "family": "roving-focus",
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

# roving-focus component contract

## Purpose

Public RovingFocusGroup bindings for @thestralui/roving-focus.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/roving-focus/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |

## States

| State | Scenario |
| --- | --- |
| RovingFocus moves through calendar views with arrow keys | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/roving-focus.generated.md)

## Evidence

- Fixture — [RovingFocusDemoFixture.tsx](../../code/test-app/src/families/RovingFocusDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

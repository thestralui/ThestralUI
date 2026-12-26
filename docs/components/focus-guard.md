---
{
  "family": "focus-guard",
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

# focus-guard component contract

## Purpose

On web, FocusGuards installs a focusable sentinel at each end of the document body so focus transitions at the document boundaries can be observed. On native it renders its children directly. Root is an alias for FocusGuards.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/focus-guard/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| FocusGuard shares one pair of guards while confirming edits | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/focus-guard.generated.md)

## Evidence

- Fixture — [FocusGuardDemoFixture.tsx](../../code/test-app/src/families/FocusGuardDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

---
{
  "family": "focus-scope",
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

# focus-scope component contract

## Purpose

Manage keyboard focus trapping and roving navigation accessibly

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/focus-scope/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `@thestralui/focus-scope:FocusScopeControllerProvider`. Other bindings accept an empty child list. |

## States

| State | Scenario |
| --- | --- |
| tab never lands focus anywhere while noFocus is active | [FocusScopeNoFocus.test.tsx](../../../../tests/web/FocusScopeNoFocus.test.tsx) |
| FocusScope loops focus within the project editor | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [FocusScopeNoFocus.test.tsx](../../../../tests/web/FocusScopeNoFocus.test.tsx)
- Fixture — [FocusScopeDemoFixture.tsx](../../../../apps/harness/src/families/FocusScopeDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

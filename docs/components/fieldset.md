---
{
  "family": "fieldset",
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

# fieldset component contract

## Purpose

Public Fieldset bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/fieldset/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Fieldset disables the address for order pickup | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/fieldset.generated.md)

## Evidence

- Fixture — [FieldsetDemoFixture.tsx](../../code/test-app/src/families/FieldsetDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

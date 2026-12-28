---
{
  "family": "label",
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

# label component contract

## Purpose

Label form elements with accessibility

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/label/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| Label focuses the recipient field when pressed | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [LabelFixture.tsx](../../../../apps/harness/src/families/LabelFixture.tsx)
- Fixture — [LabelDemoFixture.tsx](../../../../apps/harness/src/families/LabelDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

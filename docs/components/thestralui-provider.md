---
{
  "family": "thestralui-provider",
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

# thestralui-provider component contract

## Purpose

Public ThestralUIProvider bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/thestralui-provider/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| ThestralUIProvider switches only the reader to day mode | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/thestralui-provider.generated.md)

## Evidence

- Fixture — [ThestralUIProviderDemoFixture.tsx](../../code/test-app/src/families/ThestralUIProviderDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

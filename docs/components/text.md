---
{
  "family": "text",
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

# text component contract

## Purpose

Text primitives with themes custom to each font

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/text/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| candidate slot exposes target context, accessibility label, and native input/press focus path | [AdaptLiveSlotSpike.test.ts](../../code/test-app/e2e/AdaptLiveSlotSpike.test.ts) |
| nested thestralui Text does NOT inherit color (sets own theme color) | [TextNestedInheritance.test.tsx](../../code/test-app/tests/TextNestedInheritance.test.tsx) |
| standard Button passes color to text children | [StyledContextColor.test.tsx](../../code/test-app/tests/StyledContextColor.test.tsx) |
| Text preserves heading levels and inline emphasis | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/text.generated.md)

## Evidence

- Fixture — [TextFixture.tsx](../../code/test-app/src/families/TextFixture.tsx)
- Fixture — [ContextMenuFixture.tsx](../../code/test-app/src/families/ContextMenuFixture.tsx)
- Test — [AdaptLiveSlotSpike.test.ts](../../code/test-app/e2e/AdaptLiveSlotSpike.test.ts)
- Test — [TextNestedInheritance.test.tsx](../../code/test-app/tests/TextNestedInheritance.test.tsx)
- Test — [StyledContextColor.test.tsx](../../code/test-app/tests/StyledContextColor.test.tsx)
- Fixture — [TextDemoFixture.tsx](../../code/test-app/src/families/TextDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

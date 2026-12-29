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

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/text/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| candidate slot exposes target context, accessibility label, and native input/press focus path | [AdaptLiveSlotSpike.test.ts](../../../../tests/e2e/native/AdaptLiveSlotSpike.test.ts) |
| nested thestralui Text does NOT inherit color (sets own theme color) | [TextNestedInheritance.test.tsx](../../../../tests/web/TextNestedInheritance.test.tsx) |
| standard Button passes color to text children | [StyledContextColor.test.tsx](../../../../tests/web/StyledContextColor.test.tsx) |
| Text preserves heading levels and inline emphasis | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [TextFixture.tsx](../../../../apps/harness/src/families/TextFixture.tsx)
- Fixture — [ContextMenuFixture.tsx](../../../../apps/harness/src/families/ContextMenuFixture.tsx)
- Test — [AdaptLiveSlotSpike.test.ts](../../../../tests/e2e/native/AdaptLiveSlotSpike.test.ts)
- Test — [TextNestedInheritance.test.tsx](../../../../tests/web/TextNestedInheritance.test.tsx)
- Test — [StyledContextColor.test.tsx](../../../../tests/web/StyledContextColor.test.tsx)
- Fixture — [TextDemoFixture.tsx](../../../../apps/harness/src/families/TextDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [TailwindViewTextFixture.tsx](../../../../apps/harness/src/families/TailwindViewTextFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)
- Fixture — [NativeViewTextFixture.tsx](../../../../apps/harness/src/families/NativeViewTextFixture.tsx)

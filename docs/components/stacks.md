---
{
  "family": "stacks",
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

# stacks component contract

## Purpose

An optional base for creating flex-based layouts

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/stacks/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| nested dialog appears above parent dialog (z-index stacking) | [DialogFocusScope.animated.test.tsx](../../code/test-app/tests/DialogFocusScope.animated.test.tsx) |
| scrollview button + poll-style View + media card fire onPress | [SheetPressRegression.test.ts](../../code/test-app/e2e/SheetPressRegression.test.ts) |
| View renders as section | [RenderProp.test.tsx](../../code/test-app/tests/RenderProp.test.tsx) |
| Stacks saves the featured walk | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/stacks.generated.md)

## Evidence

- Fixture — [StacksFixture.tsx](../../code/test-app/src/families/StacksFixture.tsx)
- Test — [DialogFocusScope.animated.test.tsx](../../code/test-app/tests/DialogFocusScope.animated.test.tsx)
- Test — [SheetPressRegression.test.ts](../../code/test-app/e2e/SheetPressRegression.test.ts)
- Test — [RenderProp.test.tsx](../../code/test-app/tests/RenderProp.test.tsx)
- Fixture — [StacksContentFixture.tsx](../../code/test-app/src/families/StacksContentFixture.tsx)
- Test — [ResponsiveGrid.native.test.tsx](../../code/ui/components-test/ResponsiveGrid.native.test.tsx)
- Test — [ResponsiveGrid.web.test.tsx](../../code/ui/components-test/ResponsiveGrid.web.test.tsx)
- Fixture — [StacksDemoFixture.tsx](../../code/test-app/src/families/StacksDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

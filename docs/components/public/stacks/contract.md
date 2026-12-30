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

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/stacks/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| nested dialog appears above parent dialog (z-index stacking) | [DialogFocusScope.animated.test.tsx](../../../../tests/web/DialogFocusScope.animated.test.tsx) |
| scrollview button + poll-style View + media card fire onPress | [SheetPressRegression.test.ts](../../../../tests/e2e/native/SheetPressRegression.test.ts) |
| View renders as section | [RenderProp.test.tsx](../../../../tests/web/RenderProp.test.tsx) |
| Stacks saves the featured walk | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [StacksFixture.tsx](../../../../apps/harness/src/families/StacksFixture.tsx)
- Test — [DialogFocusScope.animated.test.tsx](../../../../tests/web/DialogFocusScope.animated.test.tsx)
- Test — [SheetPressRegression.test.ts](../../../../tests/e2e/native/SheetPressRegression.test.ts)
- Test — [RenderProp.test.tsx](../../../../tests/web/RenderProp.test.tsx)
- Fixture — [StacksContentFixture.tsx](../../../../apps/harness/src/families/StacksContentFixture.tsx)
- Test — [ResponsiveGrid.native.test.tsx](../../../../tests/components/ResponsiveGrid.native.test.tsx)
- Test — [ResponsiveGrid.web.test.tsx](../../../../tests/components/ResponsiveGrid.web.test.tsx)
- Fixture — [StacksDemoFixture.tsx](../../../../apps/harness/src/families/StacksDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [TailwindViewTextFixture.tsx](../../../../apps/harness/src/families/TailwindViewTextFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)
- Fixture — [NativeViewTextFixture.tsx](../../../../apps/harness/src/families/NativeViewTextFixture.tsx)

---
{
  "family": "popper",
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

# popper component contract

## Purpose

Popper measures an anchor and positions floating content and its arrow relative to that anchor. Consumers choose the placement and configure collision handling.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/popper/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| an asChild consumer can reject a sibling hover | [PopperHoverGuard.web.test.tsx](../../code/ui/components-test/PopperHoverGuard.web.test.tsx) |
| Popper positions a hint below the account name | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/popper.generated.md)

## Evidence

- Test — [PopperHoverGuard.web.test.tsx](../../code/ui/components-test/PopperHoverGuard.web.test.tsx)
- Fixture — [PopperDemoFixture.tsx](../../code/test-app/src/families/PopperDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

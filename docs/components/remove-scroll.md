---
{
  "family": "remove-scroll",
  "status": "draft",
  "since": "3.3.3",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "scrollLockPlatforms": [
    "web"
  ],
  "rendering": "client-only"
}
---

# remove-scroll component contract

## Purpose

On web, `RemoveScroll` from `@thestralui/remove-scroll` locks body scrolling while `enabled` is true. On iOS and Android it renders its children unchanged. Control scrolling on the native scroll view itself.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/remove-scroll/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| RemoveScroll shows a scrollable list of route stops | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/remove-scroll.generated.md)

## Evidence

- Fixture — [RemoveScrollDemoFixture.tsx](../../code/test-app/src/families/RemoveScrollDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

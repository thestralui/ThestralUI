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

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |

A scenario exercising a named binding is still required.

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/remove-scroll.generated.md)

## Evidence

The inventory records the outstanding demo and test coverage.

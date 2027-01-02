---
{
  "family": "swipe-action-row",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# SwipeActionRow component contract

## Purpose

Open a row or use one trailing action. The shared drawing reveals the action
before activation. See the [reference and live example](../../../reference/components/swipe-action-row/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Required | Supply the passive content of the row. |
| Fallback | Optional | The platform look provides the visible row buttons on web and Android. |

## States

| State | Scenario |
| --- | --- |
| keyboard reveal, Escape and outside clicks leave the row untouched | [Keyboard](../../../../tests/web/SwipeActionRow.test.tsx) |
| a horizontal swipe only reveals and a new tap can still open the row | [Gestures](../../../../tests/web/SwipeActionRow.test.tsx) |
| vertical touch motion yields to scrolling without activating the opener | [Scrolling](../../../../tests/web/SwipeActionRow.test.tsx) |
| the system fallback offers separate buttons and deletion needs confirmation | [Confirmation](../../../../tests/web/SwipeActionRow.test.tsx) |
| reveals drawn actions in both directions and activates the platform action | [Phone gestures](../../../../tests/e2e/native/SwipeActionRow.test.ts) |

## Tokens

The active theme supplies the row background, text and focus outline. The
platform hosts draw the system swipe treatment on phones.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/swipe-action-row.tsx)
- [Fixture](../../../../apps/harness/src/families/SwipeActionRowFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/SwipeActionRowCase.tsx)
- [Component states](../../../../tests/components/SwipeActionRow.web.test.tsx)
- [Browser gestures and keyboard](../../../../tests/web/SwipeActionRow.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/SwipeActionRow.test.ts)

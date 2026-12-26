---
{
  "family": "tooltip",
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

# tooltip component contract

## Purpose

Show a short description for a trigger and provide a spoken hint.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/tooltip/3.0.0.mdx).

### Native controls

On iPhone, press and hold the trigger to show an iOS-style callout. ThestralUI draws the callout because iOS has no [system tooltip](https://developer.apple.com/documentation/uikit/uitooltipinteraction) for touch. Lifting your finger dismisses it without activating the trigger. A regular tap still activates the trigger.

Both `Tooltip` and `TooltipSimple` use this behavior by default on iPhone. On iPad, a long press does not show a callout. Android shows a system tooltip on long press or hover. The trigger keeps its accessibility hint on all mobile devices. Web keeps the positioned React tooltip.

Set `native` to request a plain text tooltip with automatic visibility, timing and placement. In this mode custom graphics, size, content styles, placement, timing or visibility options use only the spoken hint and warn in development. Without a text label the trigger remains usable and no popup appears.

Use `native="ios"`, `native="android"` or `native={["mobile"]}` to limit the request to specific platforms. Unselected mobile platforms keep only the spoken hint. Use `native={false}` for that behavior on both platforms.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Anchor` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Anchor element. |
| `Arrow` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Arrow element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| enter animation completes after quick trigger switch | [TooltipEnterInterrupt.animated.test.tsx](../../code/test-app/tests/TooltipEnterInterrupt.animated.test.tsx) |
| opens a focus-enabled tooltip when its trigger receives keyboard focus | [TooltipFocus.test.tsx](../../code/test-app/tests/TooltipFocus.test.tsx) |
| Tooltip explains the zoom action on hover | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/tooltip.generated.md)

## Evidence

- Fixture — [TooltipFixture.tsx](../../code/test-app/src/families/TooltipFixture.tsx)
- Test — [TooltipEnterInterrupt.animated.test.tsx](../../code/test-app/tests/TooltipEnterInterrupt.animated.test.tsx)
- Test — [TooltipFocus.test.tsx](../../code/test-app/tests/TooltipFocus.test.tsx)
- Fixture — [TooltipDemoFixture.tsx](../../code/test-app/src/families/TooltipDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

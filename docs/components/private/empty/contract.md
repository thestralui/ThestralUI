---
{
  "family": "empty",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# Empty component contract

## Purpose

Explain why a list, search result or card has no content. The caller decides when to show the state and which action can change it. [Usage and live example](../../../reference/components/empty/1.0.0.mdx)

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Empty.Icon | Optional | The layout reserves no space for artwork. |
| Empty.Title | Optional | The caller can label the group directly. |
| Empty.Description | Optional | The title or action supplies the message. |
| Empty.Actions | Optional | The state can display a message alone. |

## States

| State | Scenario |
| --- | --- |
| a list item exposes a labelled group, heading, description and action | [Web list semantics](../../../../code/ui/components-test/Empty.web.test.tsx) |
| native readers reach the heading and action while the illustration stays decorative | [Native accessibility](../../../../code/ui/components-test/Empty.native.test.tsx) |
| native slots inherit size and respond to light, dark and nested themes | [Size and theme changes](../../../../code/ui/components-test/Empty.native.test.tsx) |

## Tokens

The root reads the active background color. The title and description read the active text color and heading or body font. The configured size supplies padding, gap, radius, icon dimensions, font size and line height. Centering and wrapping follow the enclosing width and writing direction.

## API

[Packed declaration table](./props.generated.md) · [Package signatures](../../../../repo/ci/gates/api/reports/thestralui--empty.api) · [Measured size band](../../../../tests/perf/web/private-size-bands.json)

## Evidence

- [Empty visual fixture](../../../../apps/harness/src/families/EmptyFixture.tsx)
- [Live example](../../../../apps/docs-site/empty-example.tsx)
- [Web component tests](../../../../code/ui/components-test/Empty.web.test.tsx)
- [Native component tests](../../../../code/ui/components-test/Empty.native.test.tsx)

---
{
  "family": "z-index-stack",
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

# z-index-stack component contract

## Purpose

`StackZIndexRoot` isolates automatic layer assignment. Use `StackZIndexContext` inside it to set the level for nested overlays.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `StackZIndexRoot` and `StackZIndexContext`. Other bindings accept an empty child list. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| StackZIndexRoot isolates sibling overlays from a second root | [ScopedZIndex.web.test.tsx](../../../../code/ui/components-test/ScopedZIndex.web.test.tsx) |
| ZIndexStack pins the annotation above the preview | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [StackZIndexRootFixture.tsx](../../../../apps/harness/src/families/StackZIndexRootFixture.tsx)
- Test — [ScopedZIndex.web.test.tsx](../../../../code/ui/components-test/ScopedZIndex.web.test.tsx)
- Fixture — [ZIndexStackDemoFixture.tsx](../../../../apps/harness/src/families/ZIndexStackDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

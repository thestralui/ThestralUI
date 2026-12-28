---
{
  "family": "adapt",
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

# adapt component contract

## Purpose

Re-render a component's contents into a different container per breakpoint or platform

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/adapt/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:Adapt`, `thestralui:AdaptPortalContents`, `thestralui:ProvideAdaptContext`, `@thestralui/adapt:Adapt`, `@thestralui/adapt:AdaptPortalContents`, `@thestralui/adapt:ProvideAdaptContext`, `@thestralui/ui:Adapt`, `@thestralui/ui:AdaptPortalContents`, `@thestralui/ui:ProvideAdaptContext`. Other bindings accept an empty child list. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Contents` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Contents element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| merges adapt target capabilities through context | [Adapt.native.test.tsx](../../../../code/ui/components-test/Adapt.native.test.tsx) |
| live-publishes adapted Dialog prop updates without remounting content | [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts) |
| Adapt moves actions into a compact toolbar | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Test — [Adapt.native.test.tsx](../../../../code/ui/components-test/Adapt.native.test.tsx)
- Test — [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts)
- Fixture — [AdaptDemoFixture.tsx](../../../../apps/harness/src/families/AdaptDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

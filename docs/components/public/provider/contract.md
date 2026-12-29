---
{
  "family": "provider",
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

# provider component contract

## Purpose

Public ClientOnly bindings for thestralui.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:ClientOnly`, `thestralui:Configuration`, `thestralui/styling:ClientOnly`, `thestralui/styling:Configuration`, `thestralui/styling:ThestralUIRoot`, `thestralui/unstyled:ClientOnly`, `thestralui/unstyled:Configuration`. Other bindings accept an empty child list. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| Provider inherits transitions from the surrounding preview | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ProviderDemoFixture.tsx](../../../../apps/harness/src/families/ProviderDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [CoreProviderFixture.tsx](../../../../apps/harness/src/families/CoreProviderFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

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

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/provider/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:ClientOnly`, `thestralui:Configuration`, `@thestralui/core:ClientOnly`, `@thestralui/core:Configuration`, `@thestralui/core:ThestralUIRoot`, `@thestralui/ui:ClientOnly`, `@thestralui/ui:Configuration`. Other bindings accept an empty child list. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| Provider inherits transitions from the surrounding preview | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/provider.generated.md)

## Evidence

- Fixture — [ProviderDemoFixture.tsx](../../code/test-app/src/families/ProviderDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

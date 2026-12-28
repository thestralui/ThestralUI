---
{
  "family": "form",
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

# form component contract

## Purpose

Collect and validate fields on native and web

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/form/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| validates required fields and focuses the first invalid native control | [FieldForm.test.ts](../../../../tests/e2e/native/FieldForm.test.ts) |
| Form previews a contact before submission | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [FormsFixture.tsx](../../../../apps/harness/src/families/FormsFixture.tsx)
- Test — [FieldForm.test.ts](../../../../tests/e2e/native/FieldForm.test.ts)
- Fixture — [FormDemoFixture.tsx](../../../../apps/harness/src/families/FormDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)

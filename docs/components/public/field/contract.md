---
{
  "family": "field",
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

# field component contract

## Purpose

Accessible labels, messages, and validation state for form controls

Usage and composition examples appear in [1.0.0.mdx](../../docs/reference/components/field/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Description` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Description element. |
| `Error` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Error element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `Label` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Label element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |

## States

| State | Scenario |
| --- | --- |
| Field reports a short profile name | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/field.generated.md)

## Evidence

- Fixture — [FieldFixture.tsx](../../code/test-app/src/families/FieldFixture.tsx)
- Fixture — [FieldDemoFixture.tsx](../../code/test-app/src/families/FieldDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

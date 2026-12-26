---
{
  "family": "alert-dialog",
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

# alert-dialog component contract

## Purpose

Show an alert prompt in a dialog

Usage and composition examples appear in [2.0.0.mdx](../../docs/reference/components/alert-dialog/2.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Action` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Action element. |
| `Cancel` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Cancel element. |
| `Content` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Content element. |
| `Description` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Description element. |
| `Destructive` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Destructive element. |
| `Overlay` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Overlay element. |
| `Portal` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Portal element. |
| `Title` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Title element. |
| `Trigger` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Trigger element. |

## States

| State | Scenario |
| --- | --- |
| AlertDialog saves a draft before closing | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/alert-dialog.generated.md)

## Evidence

- Fixture — [AlertDialogFixture.tsx](../../code/test-app/src/families/AlertDialogFixture.tsx)
- Fixture — [AlertDialogDemoFixture.tsx](../../code/test-app/src/families/AlertDialogDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

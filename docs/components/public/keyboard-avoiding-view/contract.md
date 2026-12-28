---
{
  "family": "keyboard-avoiding-view",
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

# KeyboardAvoidingView

## Purpose

Keep a form's trailing action reachable while a native software keyboard is open. For long forms, put the fields in a flexing scroll view and the action below it. [Usage example](../../../reference/components/keyboard-avoiding-view/4.0.0.mdx)

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty container reserves the same layout space. |

## States

| State | Scenario |
| --- | --- |
| iOS combines token padding with the larger of safe area and keyboard overlap | [iOS form layout](../../../../code/ui/components-test/KeyboardAvoidingView.native.test.tsx) |
| Android measures partial overlap and clears it when adjustResize shrinks the host | [Android form layout](../../../../code/ui/components-test/KeyboardAvoidingView.native.test.tsx) |
| a smaller visual viewport leaves the web form layout unchanged | [Mobile web form](../../../../tests/web/KeyboardAvoidingView.test.tsx) |

## Tokens

The consumer's space tokens set the form padding and the gap between its fields and action.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [PIN demo](../../../../apps/harness/src/families/KeyboardAvoidingViewFixture.tsx)
- [Mobile web form](../../../../tests/web/KeyboardAvoidingView.test.tsx)
- [Native keyboard and layout tests](../../../../code/ui/components-test/KeyboardAvoidingView.native.test.tsx)
- [Maestro form submission flow](../../../../tests/e2e/maestro/harness/flows/KeyboardAvoidingView.yaml)

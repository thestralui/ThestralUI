---
{
  "family": "input",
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

# input component contract

## Purpose

Input and TextArea register their text once with the nearest Field. A styled Input accepts a short decorative `prefix` and `suffix` and one labelled `action`. These stay outside the submitted value. Show password changes the secure setting on the same editor.

Usage and composition examples appear in [2.0.0.mdx](../../../reference/components/inputs/2.0.0.mdx).

### Native rendering

Use `<Input native placeholder="Name" />` for a single-line UIKit `UITextField` with a rounded rectangle or an Android Material 3 outlined `TextInputLayout` containing a `TextInputEditText`. On Android, `label` floats above the outline while editing. On iOS it supplies an accessibility label when a more specific label is absent. Use `placeholder` for the in-field prompt.

With a prefix, suffix or action, the row supplies the border and the real phone text editor keeps the keyboard, selection and autofill. A plain system field owns the border, font, focus treatment and keyboard. Multiline text, a controlled selection, length limits and editor events such as focus, key presses or submit use the React Native editor so those features keep working. Unsupported decoration requests warn in development. Use `native={false}` for the theme’s styled field.

Use `native="ios"`, `native="android"`, `native="mobile"` or an array to request the platform look. Unselected mobile platforms use the styled control.

Omitting `native` on mobile follows the app’s [`settings.design`](../../../reference/guides/design-per-platform.mdx).

Generated Input skins import `AdornedInput` and `useFieldEditor` from `thestralui/unstyled`. The first lays out the editor and its decorations. The hook connects that editor to the enclosing Field so a generated skin registers the same way as the packaged Input.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| a delayed controlled edit clears errors only after acceptance | [FieldInput.web.test.tsx](../../../../tests/components/FieldInput.web.test.tsx) |
| showing a password preserves the editor ref, selection and autofill hint | [InputAdornments.web.test.tsx](../../../../tests/components/InputAdornments.web.test.tsx) |
| password actions retain pointer selection and follow the editor in tab order | [InputAdornments.test.tsx](../../../../tests/web/InputAdornments.test.tsx) |
| shows and hides a password without losing the keyboard or submitting | [InputAdornments.test.ts](../../../../tests/e2e/native/InputAdornments.test.ts) |
| Input and TextArea refs resolve to their DOM elements and can focus them | [InputRef.test.tsx](../../../../tests/web/InputRef.test.tsx) |
| styled input + focus clause | [StyledInputFocusStyle.test.tsx](../../../../tests/web/StyledInputFocusStyle.test.tsx) |
| candidate slot exposes target context, accessibility label, and native input/press focus path | [AdaptLiveSlotSpike.test.ts](../../../../tests/e2e/native/AdaptLiveSlotSpike.test.ts) |
| TextArea preserves multi-line editing even with one visible row | [PublicContracts.web.test.tsx](../../../../tests/components/PublicContracts.web.test.tsx) |
| Input tracks the subject and remaining message length | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |
| decorations stay out of typed Form values, including a refused edit | [Adornments](../../../../tests/components/InputAdornments.web.test.tsx) |
| large text keeps units beside the value and moves the action below | [Large text](../../../../tests/web/InputAdornments.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [InputsFixture.tsx](../../../../apps/harness/src/families/InputsFixture.tsx)
- Test — [InputRef.test.tsx](../../../../tests/web/InputRef.test.tsx)
- Test — [StyledInputFocusStyle.test.tsx](../../../../tests/web/StyledInputFocusStyle.test.tsx)
- Test — [AdaptLiveSlotSpike.test.ts](../../../../tests/e2e/native/AdaptLiveSlotSpike.test.ts)
- Test — [PublicContracts.web.test.tsx](../../../../tests/components/PublicContracts.web.test.tsx)
- Fixture — [InputDemoFixture.tsx](../../../../apps/harness/src/families/InputDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- [Input with units and actions](../../../../apps/harness/src/families/InputAdornmentsFixture.tsx)
- [Input adornments case](../../../../apps/harness/src/usecases/InputAdornmentsCase.tsx)
- [Controlled edits and Field validation](../../../../tests/components/FieldInput.web.test.tsx)
- [Controlled values and disabled actions](../../../../tests/components/InputAdornments.web.test.tsx)
- [Phone keyboard and focus](../../../../tests/e2e/native/InputAdornments.test.ts)
- [Keyboard navigation and layout](../../../../tests/web/InputAdornments.test.tsx)

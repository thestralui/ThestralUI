---
{
  "family": "code-input",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# CodeInput component contract

## Purpose

Enter one verification code with one focus target. The editor accepts localized digits and preserves leading zeros. See the [reference and live example](../../../reference/components/code-input/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The component draws its own cells and provides the editor. |

## States

| State | Scenario |
| --- | --- |
| normalizes mixed digits in RTL and re-arms completion after deletion | [Editing](../../../../tests/components/CodeInput.web.test.tsx) |
| a refused edit never completes or leaks into the submitted value | [Controlled form](../../../../tests/components/CodeInput.web.test.tsx) |
| one OTP tab stop supports selection replacement and hardware deletion | [Keyboard](../../../../tests/web/CodeInput.test.tsx) |
| keeps one editor focused through completion and correction in both looks | [Phone input](../../../../tests/e2e/native/CodeInput.test.ts) |

## Tokens

The active theme supplies the cell background, text, borders and focus outline. The typography role sets the digit size and minimum line height.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/code-input.tsx)
- [Fixture](../../../../apps/harness/src/families/CodeInputFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/CodeInputCase.tsx)
- [Editing, validation and form values](../../../../tests/components/CodeInput.web.test.tsx)
- [Browser keyboard and layout](../../../../tests/web/CodeInput.test.tsx)
- [Phone keyboard and focus](../../../../tests/e2e/native/CodeInput.test.ts)

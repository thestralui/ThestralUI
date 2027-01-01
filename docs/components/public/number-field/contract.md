---
{
  "family": "number-field",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# NumberField and CurrencyField component contract

## Purpose

Edit localized amounts and return exact decimal strings or null. CurrencyField adds the currency marker and precision for the selected code. See the [reference and live example](../../../reference/components/number-field/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The editor owns its marker, sign action and draft feedback. |

## States

| State | Scenario |
| --- | --- |
| keeps decimal strings exact, normalizes negative zero and clears to null | [Exact input](../../../../tests/components/NumberField.web.test.tsx) |
| an incomplete draft blocks submit before blur and Escape restores the accepted value | [Form validation](../../../../tests/components/NumberField.web.test.tsx) |
| edits a localized selection and submits exact German and Indian decimals | [Keyboard](../../../../tests/web/NumberField.test.tsx) |
| changes sign with the decimal keyboard open and submits localized text | [Phone input](../../../../tests/e2e/native/NumberField.test.ts) |

## Tokens

Both editors use the configured text role, themed field colors and platform touch targets.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/number-field.tsx)
- [Fixture](../../../../apps/harness/src/families/NumberFieldFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/NumberFieldCase.tsx)
- [Decimal, currency and form state](../../../../tests/components/NumberField.web.test.tsx)
- [Browser input and layout](../../../../tests/web/NumberField.test.tsx)
- [Phone keyboard and sign changes](../../../../tests/e2e/native/NumberField.test.ts)

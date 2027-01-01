---
{
  "family": "stepper",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Stepper component contract

## Purpose

Adjust a quantity in fixed steps between two limits. Stepper displays a localized number and gives Field one numeric value. See the [reference and live example](../../../reference/components/stepper/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own buttons and value. |

## States

| State | Scenario |
| --- | --- |
| snaps from the minimum and keeps logical arrows in RTL | [Keyboard and direction](../../../../tests/components/Stepper.web.test.tsx) |
| refused proposals never change the form value | [Controlled form](../../../../tests/components/Stepper.web.test.tsx) |
| holding stops at a bound and leaving cancels repeat | [Press and hold](../../../../tests/web/Stepper.test.tsx) |
| adjusts the number and displays the system control | [Phone controls](../../../../tests/e2e/native/Stepper.test.ts) |

## Tokens

The theme supplies button backgrounds and text colors. The typography role controls the size and line height of the displayed quantity.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/stepper.tsx)
- [Fixture](../../../../apps/harness/src/families/StepperFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/StepperCase.tsx)
- [Values, direction and form submission](../../../../tests/components/Stepper.web.test.tsx)
- [Browser interaction](../../../../tests/web/Stepper.test.tsx)
- [Phone interaction](../../../../tests/e2e/native/Stepper.test.ts)

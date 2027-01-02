---
{
  "family": "steps",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Steps component contract

## Purpose

Show progress through an ordered set of milestones. See the [reference and live example](../../../reference/components/steps/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | Steps renders the content supplied through its props. |

## States

| State | Scenario |
| --- | --- |
| clamps completion and announces each step in source order in RTL | [Component](../../../../tests/components/Steps.web.test.tsx) |
| exposes progress and full status labels for both looks | [Phone](../../../../tests/e2e/native/Steps.test.ts) |
| keeps the ordered list and zero progress readable at narrow widths | [Browser](../../../../tests/web/Steps.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/steps.tsx)
- [Fixture](../../../../apps/harness/src/families/StepsFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/StepsCase.tsx)
- [Component tests](../../../../tests/components/Steps.web.test.tsx)
- [Browser interaction](../../../../tests/web/Steps.test.tsx)
- [Phone flow](../../../../tests/e2e/native/Steps.test.ts)

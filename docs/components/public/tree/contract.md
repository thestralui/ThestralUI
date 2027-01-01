---
{
  "family": "tree",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Tree component contract

## Purpose

Browse nested folders and select items without selecting their descendants. See the [reference and live example](../../../reference/components/tree/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own children. |

## States

| State | Scenario |
| --- | --- |
| validates one ordered value and submits selected children even when collapsed | [Component](../../../../tests/components/Tree.web.test.tsx) |
| keeps one tab stop and restores selected descendants after a collapse | [Browser](../../../../tests/web/Tree.test.tsx) |
| retains a collapsed selection and retries a separate branch in the system look | [Phone](../../../../tests/e2e/native/Tree.test.ts) |

## Tokens

Row text, selection backgrounds and controls follow the theme. Logical indentation is capped at one third of the available width.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/tree.tsx)
- [Fixture](../../../../apps/harness/src/families/TreeFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/TreeCase.tsx)
- [Component behavior](../../../../tests/components/Tree.web.test.tsx)
- [Phone behavior](../../../../tests/e2e/native/Tree.test.ts)
- [Browser behavior](../../../../tests/web/Tree.test.tsx)

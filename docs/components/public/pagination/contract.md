---
{
  "family": "pagination",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Pagination component contract

## Purpose

Move between pages of results with links or buttons. See the [reference and live example](../../../reference/components/pagination/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The control supplies its own children. |

## States

| State | Scenario |
| --- | --- |
| clamps a shrinking total without notifying the owner and hides trivial ranges | [Component](../../../../tests/components/Pagination.web.test.tsx) |
| keeps focus and one copy of each endpoint through a keyboard change | [Browser](../../../../tests/web/Pagination.test.tsx) |
| accepts a drawn page and keeps the controlled system page after refusal | [Phone](../../../../tests/e2e/native/Pagination.test.ts) |

## Tokens

The label typography sets the minimum page width. The current page uses the browser highlight colors or the selected button treatment on phones.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/pagination.tsx)
- [Fixture](../../../../apps/harness/src/families/PaginationFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/PaginationCase.tsx)
- [Component behavior](../../../../tests/components/Pagination.web.test.tsx)
- [Phone behavior](../../../../tests/e2e/native/Pagination.test.ts)
- [Browser behavior](../../../../tests/web/Pagination.test.tsx)

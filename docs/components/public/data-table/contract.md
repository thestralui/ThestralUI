---
{
  "family": "data-table",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# DataTable component contract

## Purpose

Sort, page through and select rows in a labelled table. See the [reference and live example](../../../reference/components/data-table/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| renderCell | Optional | The column text function supplies cell contents. |

## States

| State | Scenario |
| --- | --- |
| sorts the complete data before paging, keeps ties stable and resets the page after sorting | [Component](../../../../tests/components/DataTable.web.test.tsx) |
| uses real table semantics, stable ties and a keyboard-operated mixed page selector | [Browser](../../../../tests/web/DataTable.test.tsx) |
| keeps selections across pages and switches to compact system records | [Phone](../../../../tests/e2e/native/DataTable.test.ts) |

## Tokens

The surface color keeps pinned cells opaque. Text and separators use theme colors and grow with the typography role.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/data-table.tsx)
- [Fixture](../../../../apps/harness/src/families/DataTableFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/DataTableCase.tsx)
- [Component behavior](../../../../tests/components/DataTable.web.test.tsx)
- [Phone behavior](../../../../tests/e2e/native/DataTable.test.ts)
- [Browser behavior](../../../../tests/web/DataTable.test.tsx)

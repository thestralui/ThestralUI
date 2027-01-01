---
{
  "family": "reorderable-list",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# ReorderableList component contract

## Purpose

Change the order of one collection and submit the ordered item IDs as one
value. See the [reference and live example](../../../reference/components/reorderable-list/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| renderItem | Required | Provide each row's content. The list supplies the handle and move buttons. |

## States

| State | Scenario |
| --- | --- |
| the first row follows the RTL document from its first paint | [Direction and action alignment](../../../../tests/web/ReorderableList.test.tsx) |
| keyboard pickup can be cancelled or dropped at the end | [Keyboard](../../../../tests/web/ReorderableList.test.tsx) |
| a real drag moves once and a different list rejects the same track ID | [Local drag](../../../../tests/web/ReorderableList.test.tsx) |
| a jump mounts distant rows and move buttons keep the new position in view | [Large collection](../../../../tests/web/ReorderableList.test.tsx) |
| moves a track by local drag and returns it with the row buttons | [Phone interaction](../../../../tests/e2e/native/ReorderableList.test.ts) |

## Tokens

The active theme supplies the row separators, grip highlight, text and focus
outline. The typography role applies to the list's label and status.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example with undo and redo](../../../../apps/docs-site/examples/reorderable-list.tsx)
- [Fixture](../../../../apps/harness/src/families/ReorderableListFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/ReorderableListCase.tsx)
- [Component values and form submission](../../../../tests/components/ReorderableList.web.test.tsx)
- [Browser drag and keyboard](../../../../tests/web/ReorderableList.test.tsx)
- [Phone drag and movement](../../../../tests/e2e/native/ReorderableList.test.ts)

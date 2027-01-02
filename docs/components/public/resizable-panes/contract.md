---
{
  "family": "resizable-panes",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# ResizablePanes component contract

## Purpose

Divide available space between two independently scrollable views. See the
[reference and live example](../../../reference/components/resizable-panes/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| first | Required | Supply the first pane, whose percentage the user adjusts. |
| second | Required | Supply the second pane, which takes the remaining space. |

## States

| State | Scenario |
| --- | --- |
| discrete controls appear on hover or focus and stay available between buttons | [Divider actions](../../../../tests/web/ResizablePanes.test.tsx) |
| keyboard resizing follows the separator orientation and measured limits | [Keyboard](../../../../tests/web/ResizablePanes.test.tsx) |
| Escape and lost capture revert a drag while release commits once | [Pointer](../../../../tests/web/ResizablePanes.test.tsx) |
| stacking preserves the preferred percentage and RTL puts the first pane on the right | [Responsive layout](../../../../tests/web/ResizablePanes.test.tsx) |
| resizes the first pane from either side and leaves the other pane visible | [Phone interaction](../../../../tests/e2e/native/ResizablePanes.test.ts) |

## Tokens

The active theme supplies the separator, grip, focus outline and drag highlight.
Each pane keeps its own content styles.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/resizable-panes.tsx)
- [Fixture](../../../../apps/harness/src/families/ResizablePanesFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/ResizablePanesCase.tsx)
- [Component state and limits](../../../../tests/components/ResizablePanes.web.test.tsx)
- [Browser gestures and layout](../../../../tests/web/ResizablePanes.test.tsx)
- [Phone gestures and adjustment](../../../../tests/e2e/native/ResizablePanes.test.ts)

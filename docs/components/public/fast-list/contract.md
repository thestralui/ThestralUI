---
{
  "family": "fast-list",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# FastList component contract

## Purpose

Display a long vertical list or horizontal rail in a bounded viewport. The
renderer reuses cells as items enter and leave the visible range. See the
[reference and live route](../../../reference/components/fast-list/4.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| renderList | Required | The renderer provides the list component and item context. |
| renderItem | Required | Each data item needs a row renderer. |
| ListHeaderComponent | Optional | The first row starts at the leading edge. |
| ListFooterComponent | Optional | The list ends with the final row. |
| ItemSeparatorComponent | Optional | Vertical lists show themed dividers. Horizontal lists omit them. |
| loadingPlaceholder | Optional | An Android horizontal list waits for its initial cells without a preview. |

## States

| State | Scenario |
| --- | --- |
| a downward pull from the start refreshes once and respects the controlled state | [Web refresh](../../../../tests/components/FastList.web.test.tsx) |
| remeasures wrapped, translated and scaled rows in the same horizontal scrollport | [Web measurement](../../../../tests/components/FastList.web.test.tsx) |
| resolves sizing, separators and indicators through the active theme | [Native appearance](../../../../tests/components/FastList.native.test.tsx) |
| keeps every horizontal item mounted while the screen reader is active | [Native reading order](../../../../tests/components/FastList.native.test.tsx) |

## Tokens

The configured size scale supplies the default row estimate. Vertical dividers
use the theme border color and configured border width. The automatic scroll
indicator follows the surrounding color scheme.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Interactive route](../../../../apps/docs-site/examples/fast-list.tsx)
- [Scroll benchmark](../../../../apps/harness/src/usecases/FastListBench.tsx)
- [Web scrolling and layout](../../../../tests/components/FastList.web.test.tsx)
- [Native scrolling and layout](../../../../tests/components/FastList.native.test.tsx)

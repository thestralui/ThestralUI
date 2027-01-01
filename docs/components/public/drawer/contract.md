---
{
  "family": "drawer",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Drawer component contract

## Purpose

Show a temporary side panel while preserving the underlying page and its
state. See the [reference and live example](../../../reference/components/drawer/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Required | Supply the page that sits behind the panel. |
| renderPanel | Required | Supply the panel content. The function receives a close request. |

## States

| State | Scenario |
| --- | --- |
| Tab stays in the drawer and Escape dismisses only the top layer | [Keyboard](../../../../tests/web/Drawer.test.tsx) |
| cancelling an edge drag restores the panel before a second drag closes it | [Pointer capture](../../../../tests/web/Drawer.test.tsx) |
| the system dialog follows both RTL edges and honors a refused dismissal | [Controlled state](../../../../tests/web/Drawer.test.tsx) |
| the panel leaves a reachable backdrop at narrow widths | [Layout](../../../../tests/web/Drawer.test.tsx) |
| keeps filters usable with the keyboard and respects the owner on dismissal | [Phone interaction](../../../../tests/e2e/native/Drawer.test.ts) |

## Tokens

The active theme supplies the panel background, text and focus outline.
The viewport and safe area constrain the panel and its scrollable content.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/drawer.tsx)
- [Fixture](../../../../apps/harness/src/families/DrawerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/DrawerCase.tsx)
- [Component states](../../../../tests/components/Drawer.web.test.tsx)
- [Browser keyboard and layout](../../../../tests/web/Drawer.test.tsx)
- [Phone keyboard and dismissal](../../../../tests/e2e/native/Drawer.test.ts)

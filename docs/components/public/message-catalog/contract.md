---
{
  "family": "message-catalog",
  "status": "draft",
  "since": "3.4.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Message catalog

## Purpose

`MessageProvider` supplies translated component labels to its descendants. Each nested provider inherits the enclosing catalog and overrides the keys supplied in its `messages` prop.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty provider renders no controls. |

## States

| State | Scenario |
| --- | --- |
| preserves the English accessible names without a provider | [Fallback labels](../../../../code/ui/components-test/MessageCatalog.web.test.tsx) |
| composes scoped translations and gives component labels precedence | [Nested overrides](../../../../code/ui/components-test/MessageCatalog.web.test.tsx) |

## Tokens

Messages are text strings. The provider inherits its enclosing ThestralUI theme.

## API

`@thestralui/core` exports `useMessages()` to read the active `Readonly<MessageCatalog>`.
Import `MessageProvider` and the `MessageCatalog` type from `@thestralui/core` or `thestralui`.

[Packed declaration table](props.generated.md)

## Evidence

The dialog close control inherits a translated accessible name. [Message catalog fixture](../../../../apps/harness/src/families/MessageCatalogFixture.tsx)

The suite checks inherited messages and component overrides. [Message catalog tests](../../../../code/ui/components-test/MessageCatalog.web.test.tsx)

---
{
  "family": "breadcrumbs",
  "status": "draft",
  "since": "4.0.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# Breadcrumbs component contract

## Purpose

Show the route from the first ancestor to the current page. The caller supplies destinations in reading order and can localize the navigation and overflow labels. See the [component reference](../../../reference/components/breadcrumbs/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Items | Required | An empty array renders no trail. |
| Current page | Required | The final item supplies the current page, including for a single-item trail. |
| Overflow | Optional | All items appear inline when they fit within the visible limit. |
| Separators | Optional | The first entry has no leading separator. |

## States

| State | Scenario |
| --- | --- |
| renders ordered ancestors and marks exactly one current page | [Breadcrumbs.web.test.tsx](../../../../code/ui/components-test/Breadcrumbs.web.test.tsx) |
| reveals hidden pages in order and restores focus when dismissed | [Breadcrumbs.web.test.tsx](../../../../code/ui/components-test/Breadcrumbs.web.test.tsx) |
| mirrors decorative separators while preserving link order in RTL | [Breadcrumbs.web.test.tsx](../../../../code/ui/components-test/Breadcrumbs.web.test.tsx) |
| opens the native overflow and activates a hidden destination once | [Breadcrumbs.native.test.tsx](../../../../code/ui/components-test/Breadcrumbs.native.test.tsx) |
| resolves text sizes and colors from the active native theme | [Breadcrumbs.native.test.tsx](../../../../code/ui/components-test/Breadcrumbs.native.test.tsx) |

## Tokens

Trail text uses the active theme, including nested themes. The size prop selects typography from the consumer's configuration.

## API

[Packed declaration table](props.generated.md) · [Package signatures](../../../../repo/ci/gates/api/reports/thestralui--breadcrumbs.api)

## Evidence

- [Visual fixture](../../../../apps/harness/src/families/BreadcrumbsFixture.tsx)
- [Live example](../../../../apps/docs-site/examples/breadcrumbs.tsx)
- [Web semantics and keyboard interaction](../../../../code/ui/components-test/Breadcrumbs.web.test.tsx)
- [Native accessibility, interaction and theming](../../../../code/ui/components-test/Breadcrumbs.native.test.tsx)

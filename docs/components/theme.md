---
{
  "family": "theme",
  "status": "draft",
  "since": "3.3.3",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# theme component contract

## Purpose

Public FontLanguage bindings for thestralui.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/theme/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| config variables resolve through themes, nested patch wins nearest | [ThemeUpdate.test.tsx](../../code/test-app/tests/ThemeUpdate.test.tsx) |
| the default face resolves its own family and metrics | [FontLanguageSwap.test.tsx](../../code/test-app/tests/FontLanguageSwap.test.tsx) |
| should show initial red theme | [ThemeChangeBasic.test.ts](../../code/test-app/e2e/ThemeChangeBasic.test.ts) |
| Theme changes the scheme of a bilingual sign | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/theme.generated.md)

## Evidence

- Fixture — [ThemeFixture.tsx](../../code/test-app/src/families/ThemeFixture.tsx)
- Test — [ThemeUpdate.test.tsx](../../code/test-app/tests/ThemeUpdate.test.tsx)
- Test — [FontLanguageSwap.test.tsx](../../code/test-app/tests/FontLanguageSwap.test.tsx)
- Test — [ThemeChangeBasic.test.ts](../../code/test-app/e2e/ThemeChangeBasic.test.ts)
- Fixture — [ThemeDemoFixture.tsx](../../code/test-app/src/families/ThemeDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

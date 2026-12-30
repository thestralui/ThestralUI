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

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |

## States

| State | Scenario |
| --- | --- |
| config variables resolve through themes, nested patch wins nearest | [ThemeUpdate.test.tsx](../../../../tests/web/ThemeUpdate.test.tsx) |
| the default face resolves its own family and metrics | [FontLanguageSwap.test.tsx](../../../../tests/web/FontLanguageSwap.test.tsx) |
| should show initial red theme | [ThemeChangeBasic.test.ts](../../../../tests/e2e/native/ThemeChangeBasic.test.ts) |
| Theme changes the scheme of a bilingual sign | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [ThemeFixture.tsx](../../../../apps/harness/src/families/ThemeFixture.tsx)
- Test — [ThemeUpdate.test.tsx](../../../../tests/web/ThemeUpdate.test.tsx)
- Test — [FontLanguageSwap.test.tsx](../../../../tests/web/FontLanguageSwap.test.tsx)
- Test — [ThemeChangeBasic.test.ts](../../../../tests/e2e/native/ThemeChangeBasic.test.ts)
- Fixture — [ThemeDemoFixture.tsx](../../../../apps/harness/src/families/ThemeDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [ThemePersistenceFixture.tsx](../../../../apps/harness/src/families/ThemePersistenceFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

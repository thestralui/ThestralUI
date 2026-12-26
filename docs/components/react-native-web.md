---
{
  "family": "react-native-web",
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

# react-native-web component contract

## Purpose

Public ActivityIndicator bindings for @thestralui/react-native-web.

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/react-native-web/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| None | None | This declaration has no child content slot or named component part. |

## States

| State | Scenario |
| --- | --- |
| ReactNativeWeb selects a different palette | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/react-native-web.generated.md)

## Evidence

- Fixture — [ReactNativeWebDemoFixture.tsx](../../code/test-app/src/families/ReactNativeWebDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

---
{
  "family": "sheet",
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

# sheet component contract

## Purpose

A bottom sheet that animates

Usage and composition examples appear in [3.0.0.mdx](../../../reference/components/sheet/3.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | An empty child list supplies no child elements. |
| `Background` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Background element. |
| `Consumer` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Consumer element. |
| `Container` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Container element. |
| `Controlled` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Controlled element. |
| `Handle` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Handle element. |
| `Overlay` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Overlay element. |
| `Provider` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Provider element. |
| `Root` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Root element. |
| `ScrollView` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned ScrollView element. |

## States

| State | Scenario |
| --- | --- |
| animates in even when the driver drops completion callbacks | [SheetFirstOpen.native.test.tsx](../../../../tests/components/SheetFirstOpen.native.test.tsx) |
| live-publishes adapted Dialog prop updates without remounting content | [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts) |
| Sheet opens the itinerary | [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](props.generated.md)

## Evidence

- Fixture — [SheetFixture.tsx](../../../../apps/harness/src/families/SheetFixture.tsx)
- Test — [SheetFirstOpen.native.test.tsx](../../../../tests/components/SheetFirstOpen.native.test.tsx)
- Test — [DialogSheetAdaptHandoff.test.ts](../../../../tests/e2e/native/DialogSheetAdaptHandoff.test.ts)
- Fixture — [SheetSectionRailFixture.tsx](../../../../apps/harness/src/families/SheetSectionRailFixture.tsx)
- Test — [SheetSectionRail.native.test.tsx](../../../../tests/components/SheetSectionRail.native.test.tsx)
- Fixture — [SheetDemoFixture.tsx](../../../../apps/harness/src/families/SheetDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../../../tests/web/ComponentDemos.test.tsx)
- Fixture — [SheetPresentationFixture.tsx](../../../../apps/harness/src/families/SheetPresentationFixture.tsx)
- Test — [PublicSubpaths.test.tsx](../../../../tests/web/PublicSubpaths.test.tsx)

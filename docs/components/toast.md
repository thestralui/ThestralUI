---
{
  "family": "toast",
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

# toast component contract

## Purpose

Accessible toasts with stacking, gestures, and animations

Usage and composition examples appear in [3.0.0.mdx](../../docs/reference/components/toast/3.0.0.mdx).

### Native behavior

By default Toast renders its in-app list. Set `native` on the root to use platform messages, or pass a platform name or array such as `native={['android']}`. A plain title uses Android Toast. A duration from 1 through 2000 ms selects the short interval (about 2 seconds). All other values, including `Infinity`, select the long interval (about 3.5 seconds). Android controls the exact timing. Development builds warn when you request a duration other than 2000 or 3500 ms. `onAutoClose` runs when the toast disappears. If Android silently drops a queued toast, it runs after the queue timeout.

An action, cancel action, description or loading state uses a Material Snackbar. Loading messages stay open until updated or dismissed unless you set a duration. Android uses the text in custom content and warns in development. Provide a title or description for content without readable text. Android supports one action, so `action` takes precedence over `cancel` and development builds warn if both are supplied. The OS positions messages independently of the width of their React parent. On iOS, UIKit has no toast. The declared Burnt adapter displays transient notices and a system alert presents actions. Import `@thestralui/native/setup-burnt` for iOS. On web, notification requests that cannot be shown use the in-app list.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | Optional | Required by `thestralui:Toast`, `thestralui:ToastItem`, `@thestralui/toast:Toast`, `@thestralui/ui:Toast`. Other bindings accept an empty child list. |
| `Action` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Action element. |
| `Close` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Close element. |
| `Description` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Description element. |
| `Icon` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Icon element. |
| `Item` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Item element. |
| `List` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned List element. |
| `Title` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Title element. |
| `Viewport` | Optional | Compose this part when its element is needed. Omission supplies no caller-owned Viewport element. |

## States

| State | Scenario |
| --- | --- |
| swipe right dismisses toast | [Toast.test.tsx](../../code/test-app/tests/Toast.test.tsx) |
| keeps toast context through the native portal fallback | [Toast.native.test.tsx](../../code/ui/components-test/Toast.native.test.tsx) |
| Toast offers undo after archiving a note | [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx) |

## Tokens

Token values come from the consumer’s ThestralUI configuration.

## API

[Packed declaration table](api/toast.generated.md)

## Evidence

- Fixture — [ToastFixture.tsx](../../code/test-app/src/families/ToastFixture.tsx)
- Test — [Toast.test.tsx](../../code/test-app/tests/Toast.test.tsx)
- Test — [Toast.native.test.tsx](../../code/ui/components-test/Toast.native.test.tsx)
- Fixture — [ToastDemoFixture.tsx](../../code/test-app/src/families/ToastDemoFixture.tsx)
- Test — [ComponentDemos.test.tsx](../../code/test-app/tests/ComponentDemos.test.tsx)

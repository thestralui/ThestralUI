---
{
  "family": "avatar-group",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# AvatarGroup component contract

## Purpose

Show a short row of people and let readers reveal the rest. See the [reference and live example](../../../reference/components/avatar-group/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | AvatarGroup renders the content supplied through its props. |

## States

| State | Scenario |
| --- | --- |
| requests only visible faces and keeps named fallbacks on failure | [Component](../../../../tests/components/AvatarGroup.web.test.tsx) |
| reveals only the requested members in both looks | [Phone](../../../../tests/e2e/native/AvatarGroup.test.ts) |
| shows initials on image failure and reveals hidden members with the keyboard | [Browser](../../../../tests/web/AvatarGroup.test.tsx) |

## Tokens

The active theme supplies text and surface colors. Text follows the configured typography and the reader’s text size.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/avatar-group.tsx)
- [Fixture](../../../../apps/harness/src/families/AvatarGroupFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/AvatarGroupCase.tsx)
- [Component tests](../../../../tests/components/AvatarGroup.web.test.tsx)
- [Browser interaction](../../../../tests/web/AvatarGroup.test.tsx)
- [Phone flow](../../../../tests/e2e/native/AvatarGroup.test.ts)

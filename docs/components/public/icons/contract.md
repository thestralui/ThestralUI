---
{
  "family": "icons",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": [
    "native",
    "web"
  ],
  "rendering": "client-only"
}
---

# Icon component contract

## Purpose

Draw a named monochrome symbol using the current theme and the platform SVG host.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | The named drawing supplies the paths. |

## States

| State | Scenario |
| --- | --- |
| Icons preserve the drawing, size and stroke of every named glyph | [Icons.test.tsx](../../../../tests/web/Icons.test.tsx) |

## Tokens

A string size resolves through the configured font scale. The stroke inherits the theme foreground unless a caller supplies a color.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [IconsFixture.tsx](../../../../apps/harness/src/families/IconsFixture.tsx)
- [Icons.test.tsx](../../../../tests/web/Icons.test.tsx)

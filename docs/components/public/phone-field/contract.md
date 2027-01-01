---
{
  "family": "phone-field",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# PhoneField component contract

## Purpose

Collect one international telephone number through a country picker and a formatted local editor. See the [reference and live example](../../../reference/components/phone-field/1.0.0.mdx).

The editor proposes a plus sign and ASCII digits, including partial entries. Clearing the number proposes an empty string. Changing country preserves the national digits. A full international paste can select a different country. Field validation owns completion rules and the application owns verification.

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| Children | None | PhoneField owns the country picker and telephone editor. |
| Prefix, suffix and action | Optional | The editor shows only the number and its placeholder. |

## States

| State | Scenario |
| --- | --- |
| local digits and international paste produce one canonical proposal per edit | [Local entry and paste](../../../../tests/components/PhoneField.web.test.tsx) |
| an owner can reject a pasted number without changing the accepted country | [Controlled form](../../../../tests/components/PhoneField.web.test.tsx) |
| an empty field changes dialling plan before handling a British trunk prefix | [Country choice](../../../../tests/components/PhoneField.web.test.tsx) |
| Field validates the number, excludes disabled controls and submits RTL digits | [Field validation](../../../../tests/components/PhoneField.web.test.tsx) |
| typing formats the local number while Form receives international values | [Keyboard](../../../../tests/web/PhoneField.test.tsx) |
| a selected dialling code and an international paste update the same field | [International paste](../../../../tests/web/PhoneField.test.tsx) |
| RTL keeps telephone digits in order and disabled fields lock both controls | [Layout and disabled state](../../../../tests/web/PhoneField.test.tsx) |
| keeps the phone keyboard open through local entry and international replacement | [Phone input](../../../../tests/e2e/native/PhoneField.test.ts) |

## Tokens

The active theme supplies text, background, border and focus colors. The editor uses the configured typography role and platform touch targets. The `phone.country` message defaults to “Country or region”.

## Number rules

Only the PhoneField entry loads the `libphonenumber-js/min` integration. Version 1.13.19 uses the MIT license. Its maintained dialling plans account for national trunk prefixes and countries that share a calling code. A calling-code table alone cannot decide when to remove a leading zero or which country a pasted number belongs to.

The minimal metadata covers 245 countries and occupies 83,638 raw bytes. The complete npm package occupies 10,201,243 bytes unpacked across all files. The packed web entry adds 48,200 gzip bytes to the styled View fixture, including the picker and editor. The View, Text, Button and Glass probes stayed the same size.

## API

`thestralui/phone-field` exports `PhoneField`, `PhoneFieldProps` and `PhoneCountry`. The country type uses the package's `CountryCode` union.

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/phone-field.tsx)
- [Fixture](../../../../apps/harness/src/families/PhoneFieldFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/PhoneFieldCase.tsx)
- [Local digits, owner control and forms](../../../../tests/components/PhoneField.web.test.tsx)
- [Browser keyboard, paste and layout](../../../../tests/web/PhoneField.test.tsx)
- [Phone keyboard and replacement](../../../../tests/e2e/native/PhoneField.test.ts)

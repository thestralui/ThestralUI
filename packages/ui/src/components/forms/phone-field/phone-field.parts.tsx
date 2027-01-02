'use client'

import { memo, useMemo, useRef, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { numericSequence } from '../../../runtime/numberFormat.model'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { nativeControlTarget } from '../../native-control-target'
import { FieldBoundary } from '../field/field-boundary'
import { useValueField } from '../field/use-value-field'
import { Input } from '../input/input.skin'
import { localeDigits } from '../input/locale-digits'
import { PhoneCountryPicker } from './country-picker'
import type { PhoneDraft, PhoneFieldProps, PhoneRules } from './phone-field.types'

// The choices don't change on each keystroke.
const CountryPicker = memo(PhoneCountryPicker)

export function createPhoneField<Country extends string>(rules: PhoneRules<Country>) {
  const regions = new Map(rules.options.map(({ value }) => [String(value), value]))
  function read(country: Country, input: string): PhoneDraft<Country> {
    return rules.format(country, input) ?? { country, value: '', text: '', national: '' }
  }

  return function PhoneField(props: PhoneFieldProps<Country>) {
    const { testID, locale, prefix, suffix, action } = props
    const system = useLook(props.native)
    const direction = useDirection(props.direction)
    const large = useAccessibleLayout()
    const typography = useControlTypography(props.typographyRole ?? 'body')
    const digits = useMemo(() => localeDigits(locale), [locale])
    const label = useLeafMessage(
      'phone.country',
      'Country or region',
      undefined,
      props.countryLabel
    )
    const initial = regions.get(props.defaultCountry ?? '') ?? rules.defaultCountry
    const [local, setLocal] = useState(() =>
      read(initial, props.value ?? props.defaultValue ?? '')
    )
    const proposal = useRef<PhoneDraft<Country> | undefined>(undefined)
    const [selection, setSelection] = useState<{ start: number; end: number }>()
    const controlled = useMemo(
      () => (props.value === undefined ? undefined : read(initial, props.value).value),
      [initial, props.value]
    )
    const field = useValueField<string>(
      { ...props, value: controlled, defaultValue: local.value },
      '',
      {
        input: 'draft',
        onAccept(value) {
          if (proposal.current?.value === value) accept(proposal.current)
        },
      }
    )
    const current = field.value === local.value ? local : read(local.country, field.value)
    // External replacements update the selected country silently. A matching
    // accepted edit keeps its national draft, including any leading trunk digit.
    useIsomorphicLayoutEffect(() => {
      if (current !== local) {
        setLocal((last) => (last.value === field.value ? last : current))
      }
    }, [current, local, field.value])
    const locked = field.disabled || field.readOnly
    // LTR paragraph direction alone still swaps Arabic-Indic digit groups.
    // Use the same displayed offsets for the resting value and edits.
    const localize = (text: string) =>
      numericSequence(text.replace(/[0-9]/g, (n) => digits.digits[Number(n)]))
    const display = localize(current.text)
    const decode = (text: string) =>
      Array.from(text, (char) => digits.decode(char) ?? '').join('')
    const range = useRef({ start: 0, end: 0 })

    function accept(next: PhoneDraft<Country>) {
      setLocal(next)
      if (next.country !== local.country) props.onCountryChange?.(next.country)
    }

    function propose(next: PhoneDraft<Country>) {
      proposal.current = next
      if (next.value === field.value) accept(next)
      else field.setValue(next.value)
    }

    const choose = useEvent((code: string) => {
      const country = regions.get(code)
      if (!country || country === current.country || locked) return
      const next = rules.format(country, current.national)
      if (next) propose(next)
    })

    function edit(raw: string, offset?: number | null) {
      if (locked) return
      const entered = raw
        .trim()
        .replace(/^tel:/i, '')
        .replace(/[\u200e\u200f\u061c]/g, '')
      const normalized = Array.from(entered, (char) => digits.decode(char) ?? char).join(
        ''
      )
      if (!/^[+＋]?[0-9\s()./\u2010-\u2015-]*$/.test(normalized)) return
      const international = /^[+＋]/.test(normalized)
      const caret =
        offset ?? Math.max(0, raw.length - (display.length - range.current.end))
      const tail = decode(raw.slice(caret)).length
      let numbers = decode(raw)
      // Removing just a formatting mark should not trap Backspace at a separator.
      if (!international && raw.length < display.length && numbers === decode(display)) {
        const before = numbers.length - tail
        const at = range.current.start === caret ? before : before - 1
        if (at >= 0) numbers = numbers.slice(0, at) + numbers.slice(at + 1)
      }
      const next = rules.format(current.country, (international ? '+' : '') + numbers)
      if (!next) return
      const formatted = localize(next.text)
      if (tail && formatted !== raw) {
        // Count from the end: pasted international prefixes may have moved into the picker.
        let position = formatted.length
        let remaining = tail
        while (position && remaining) {
          if (digits.decode(formatted[--position])) remaining--
        }
        setSelection({ start: position, end: position })
      } else setSelection(undefined)
      propose(next)
    }

    return (
      <FieldBoundary>
        <View
          style={props.style}
          direction={direction}
          flexDirection={large ? 'column' : 'row'}
          alignItems={large ? 'stretch' : 'center'}
          minWidth={0}
          gap={8}
        >
          <CountryPicker
            system={system}
            locale={locale}
            testID={testID && testID + '-country'}
            label={label}
            disabled={locked}
            direction="ltr"
            value={current.country}
            options={rules.options}
            onValueChange={choose}
          />
          <Input
            {...field.editorProps}
            ref={field.controlRef}
            testID={testID}
            native={system}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            autoCorrect={false}
            {...(!isWeb &&
              large && {
                multiline: true,
                scrollEnabled: false,
                submitBehavior: 'blurAndSubmit' as const,
              })}
            direction={prefix || suffix || action ? direction : 'ltr'}
            prefix={prefix}
            suffix={suffix}
            action={action}
            flex={large ? undefined : 1}
            minWidth={0}
            minHeight={Math.max(44, nativeControlTarget.minimum)}
            fontSize={typography.token.size}
            {...(system && {
              paddingInline: large && !isWeb ? 8 : 12,
              backgroundColor: 'background',
              color: 'color',
              borderWidth: 1,
              borderRadius: isAndroid ? 4 : 8,
              borderColor: 'border-color focus:border-color-focus',
            })}
            placeholder={props.placeholder}
            value={display}
            selection={selection}
            onSelectionChange={({ nativeEvent }) => {
              range.current = nativeEvent.selection
              setSelection(undefined)
            }}
            onChange={({ target }) => edit(target.value, target.selectionStart)}
          />
        </View>
      </FieldBoundary>
    )
  }
}

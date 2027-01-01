import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from 'libphonenumber-js/min'

export type PhoneCountry = CountryCode

const countries = getCountries()
const codes = [
  ...new Set(countries.map((country) => '+' + getCountryCallingCode(country))),
]
const options = countries.map((value) => ({
  value,
  label: value + ' +' + getCountryCallingCode(value),
}))

// Preserve a shared dialling plan until the area code identifies a country.
// A pasted +1 with no geographic evidence should not jump to the first island.
function countryFor(code: string, previous: CountryCode) {
  if (getCountryCallingCode(previous) === code) return previous
  if (code === '1') return 'US'
  return countries.find((country) => getCountryCallingCode(country) === code)
}

function format(
  country: CountryCode,
  input: string
):
  | {
      country: CountryCode
      text: string
      national: string
      value: string
    }
  | undefined {
  input = input
    .trim()
    .replace(/^tel:/i, '')
    .replace(/[\s()./\u200e\u200f\u061c\u2010-\u2015-]/g, '')
  if (!/^\+?[0-9]*$/.test(input)) return
  const international = input.startsWith('+')
  const formatter = new AsYouType(international ? undefined : country)
  const formatted = formatter.input(input)
  const code = formatter.getCallingCode()
  const number = formatter.getNumber()
  if (!international && formatter.isInternational() && number) {
    return format(country, number.number)
  }
  if (international) {
    if (!code || !number) {
      // Allow a leading plus and the calling code to be entered one key at a time.
      if (input.length <= 4 && codes.some((prefix) => prefix.startsWith(input))) {
        return { country, text: input, value: '', national: '' }
      }
      return
    }
    const region = formatter.getCountry() ?? countryFor(code, country)
    if (!region) return
    country = region
  }
  const value = number?.number ?? ''
  if (value.length > 16) return
  const national = number?.nationalNumber ?? ''
  // Formatting the local draft preserves trunk prefixes as the user types.
  // International input already includes the prefix displayed by the picker.
  let text = formatted
  if (international && code) {
    text = formatted.slice(code.length + 1).trimStart()
    const local = new AsYouType(country).input(national)
    if (local !== national) text = local
  }
  return { country, text, national, value }
}

export const phoneRules = {
  defaultCountry: 'US' as CountryCode,
  options,
  format,
}

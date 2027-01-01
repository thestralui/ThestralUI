'use client'

import { phoneRules, type PhoneCountry } from '@thestralui/libphonenumber-js'
import {
  createPhoneField,
  type PhoneFieldProps as Props,
} from '@thestralui/ui/components/forms/phone-field/index'

export type { PhoneCountry }
export type PhoneFieldProps = Props<PhoneCountry>
export const PhoneField: (props: PhoneFieldProps) => React.JSX.Element =
  /* @__PURE__ */ createPhoneField(phoneRules)

import { props } from './types'

export const valid: typeof props = {
  scrollEnabled: true,
  contentContainerStyle: { minWidth: '100%' },
}

type MustBeFalse<T extends false> = T
export type RejectStringFlag = MustBeFalse<
  'yes' extends typeof props.scrollEnabled ? true : false
>
export type RejectShorthand = MustBeFalse<
  { miw: '100%' } extends typeof props.contentContainerStyle ? true : false
>
export type RejectUnknownProp = MustBeFalse<
  'madeUpProp' extends keyof typeof props ? true : false
>

import {
  mergeComponentProps as merge,
  mergeProps as mergeDefaults,
} from '../../../core/src/style/resolve/precedence'
export type GenericProps = Record<string, any>
export const mergeProps: (defaultProps: object, props: object) => GenericProps =
  mergeDefaults

export const mergeComponentProps = (
  defaultProps: object | null | undefined,
  contextProps: object | null | undefined,
  props: object
): readonly [object, null] | readonly [GenericProps, GenericProps | null] =>
  merge(process.env.THESTRALUI_TARGET === 'web', defaultProps, contextProps, props)

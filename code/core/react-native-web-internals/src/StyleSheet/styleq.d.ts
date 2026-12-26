// styleq 0.1.3 ships Flow types and an empty TypeScript declaration.
declare module 'styleq' {
  export const styleq: {
    factory(options: {
      transform(style: object): object
    }): (
      styles: import('../types').GenericStyleProp<object>
    ) => [string, Record<string, unknown> | null]
  }
}

declare module 'styleq/transform-localize-style.js' {
  export function localizeStyle(style: object, isRTL: boolean): object
}

export let nativeFontFamily: (stack: string, isAndroid: boolean) => string

export function bindNativeFontFamily(host: {
  nativeFontFamily: typeof nativeFontFamily
}) {
  ;({ nativeFontFamily } = host)
}

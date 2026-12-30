export let resolveNativeUnits: (
  key: string,
  value: string,
  styleState?: object
) => number | string

export function bindResolveNativeUnits(host: {
  resolveNativeUnits: typeof resolveNativeUnits
}) {
  ;({ resolveNativeUnits } = host)
}

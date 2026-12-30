export let createRowDirectionRef: (
  publish: (rtl: boolean) => void
) => (value: unknown) => void

export function bindGroupDirection(host: {
  createRowDirectionRef: typeof createRowDirectionRef
}) {
  ;({ createRowDirectionRef } = host)
}

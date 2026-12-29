export const isServerSide: boolean = true

const idFn = () => {}

export function useForceUpdate(): () => void {
  return idFn
}

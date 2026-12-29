import type { Variable, VariableValGeneric } from '../types/types'
export function getSize(
  size: Variable | string | number | boolean | undefined | VariableValGeneric
): Variable<number>

import { isVariable, isWeb } from '@thestralui/core'
import type {
  FontLineHeightTokens,
  FontSizeTokens,
  SizeTokens,
  SpaceTokens,
} from '@thestralui/core'

// unused code - not exported could be used for cross compat calc() functions

/**
 * Simple calc() that handles native + web
 *   on web: outputs a calc() string
 *   on native: outputs a plain number
 */

export type CalcVal =
  | string
  | number
  | SizeTokens
  | SpaceTokens
  | FontSizeTokens
  | FontLineHeightTokens

type Operation = (a: number, b: number) => number
const operators = {
  '+': (a: number, b: number): number => a + b,
  '-': (a: number, b: number): number => a - b,
  '/': (a: number, b: number): number => a / b,
  '*': (a: number, b: number): number => a * b,
}

type Operator = keyof typeof operators

export const calc = (...valuesAndOperators: (CalcVal | Operator)[]): string | number => {
  if (isWeb) {
    let res = 'calc('
    for (const cur of valuesAndOperators) {
      if (operators[cur as Operator]) {
        // spaces are significant
        res += ` ${cur} `
      } else {
        res += convertToVariableOrNumber(cur)
      }
    }
    return `${res})`
  }

  let res = 0
  let nextOp: Operation | null = null
  for (const cur of valuesAndOperators) {
    if (operators[cur as Operator]) {
      nextOp = operators[cur as Operator]
    } else {
      if (nextOp) {
        res = nextOp(res, cur as number)
        nextOp = null
      } else {
        res = +cur
      }
    }
  }

  return res
}

const convertToVariableOrNumber = (v: any): string => {
  const varOrVal = isVariable(v) ? v.variable : v
  if (typeof varOrVal === 'number') {
    return `${varOrVal}px`
  }
  return varOrVal
}

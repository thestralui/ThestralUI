import { getConfig } from '../config'

let inverseShorthands: Record<string, string> | null = null

export const getShorthandValue = (props: Record<string, any>, key: string) => {
  inverseShorthands ||= getConfig().inverseShorthands
  return props[key] ?? (inverseShorthands ? props[inverseShorthands[key]] : undefined)
}

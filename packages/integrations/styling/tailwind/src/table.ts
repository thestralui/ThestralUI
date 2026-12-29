import { grammarDecisions } from './toolingRegistry'
import { formatGrammarTable } from '@thestralui/core/style/tooling/table'

export function generateGrammarTable(): string {
  return formatGrammarTable(grammarDecisions)
}

export const grammarTable: string = generateGrammarTable()

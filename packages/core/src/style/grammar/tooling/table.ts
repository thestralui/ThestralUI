import { grammarDecisions } from './toolingRegistry'
import { formatGrammarTable } from './formatTable'

export function generateGrammarTable(): string {
  return formatGrammarTable(grammarDecisions)
}

export const grammarTable: string = generateGrammarTable()

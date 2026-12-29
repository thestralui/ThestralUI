import prompts from 'prompts'

export async function resolveStyleValueSyntax(
  setting?: 'string' | 'object' | 'both'
): Promise<'string' | 'object' | 'both'> {
  if (setting === 'string' || setting === 'object' || setting === 'both') {
    return setting
  }
  if (!process.stdin.isTTY) {
    return 'both'
  }
  const response = await prompts({
    type: 'select',
    name: 'syntax',
    message: 'Which style value syntax would you like to document?',
    choices: [
      { title: 'both - document both string and object syntax', value: 'both' },
      { title: 'string - e.g. bg="red hover:blue"', value: 'string' },
      { title: 'object - e.g. bg={{ default: "red", hover: "blue" }}', value: 'object' },
    ],
    initial: 0,
  })
  return response.syntax || 'both'
}

import prompts from 'prompts'

import type { Template } from '../templates'

export const getTemplateInfo = async (
  templates: Template[],
  template?: string
): Promise<Template> => {
  const validTemplates = templates.map(({ value }) => value).join(', ')
  const getValidTemplate = (name?: string) =>
    typeof name === 'string' && templates.find(({ value }) => value === name)
  let res = getValidTemplate(template)
  if (template && !res) {
    console.warn(`template ${template} is not valid. valid options: ${validTemplates}`)
    process.exit(1)
  }
  if (!res) {
    template = (
      await prompts({
        name: 'template',
        type: 'select',
        message: `Pick a template:`,
        choices: templates,
      })
    ).template
  }
  res = getValidTemplate(`${template}`)
  if (!res) {
    console.warn(`template ${template} is not valid. valid options: ${validTemplates}`)
    process.exit(1)
  }
  return res
}

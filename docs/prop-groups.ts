// The packed declaration probe generates the members of each section.
export const propGroups = {
  style: 'Style props',
  view: 'View props',
  text: 'Text props',
  accessibility: 'Accessibility props',
  events: 'Event handlers',
  html: 'HTML attributes',
  native: 'React Native props',
  editor: 'Native editor props',
}

export type PropGroup = keyof typeof propGroups

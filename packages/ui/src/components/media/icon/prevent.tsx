export const prevent = (e: Pick<Event, 'preventDefault' | 'stopPropagation'>) => [
  e.preventDefault(),
  e.stopPropagation(),
]

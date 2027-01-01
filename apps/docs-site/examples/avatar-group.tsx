import { useState } from 'react'
import { AvatarGroup } from 'thestralui/avatar-group'

export const summary = 'Show the people working on a project.'
export const variants = 'Change the limit to fit a compact card or an expanded roster.'
export const accessibility =
  'Each person has one full name. The last button says how many people remain.'

const team = [
  { id: 'm', name: 'Mia Chen', initials: 'MC' },
  { id: 'j', name: 'Jules Moreau', initials: 'JM' },
  { id: 'a', name: 'Anika Rao', initials: 'AR' },
  { id: 'b', name: 'Bo Lee', initials: 'BL' },
]

export default function Example() {
  const [limit, setLimit] = useState(3)
  return <AvatarGroup people={team} limit={limit} showAll={() => setLimit(team.length)} />
}

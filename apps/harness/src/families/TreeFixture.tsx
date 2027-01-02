import { Tree } from 'thestralui/tree'

export function TreeFixture() {
  return (
    <Tree
      label="Project folders"
      nodes={[
        {
          id: 'design',
          label: 'Design',
          children: [
            { id: 'drafts', label: 'Drafts' },
            { id: 'review', label: 'In review' },
          ],
        },
        { id: 'archive', label: 'Archive' },
      ]}
      multiple
      defaultValue={['review']}
      defaultExpanded={['design']}
    />
  )
}

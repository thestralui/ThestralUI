import { useState } from 'react'
import { Button, Text, XStack } from 'thestralui'
import { Tree, type TreeNode } from 'thestralui/tree'
import { DemoFrame } from '../families/DemoFrame'

const inbox = {
  id: 'inbox',
  label: 'Inbox',
  children: [
    { id: 'drafts', label: 'Drafts' },
    { id: 'locked', label: 'Locked', disabled: true },
    { id: 'receipts', label: 'Receipts' },
  ],
}

export function TreeCase() {
  const [system, setSystem] = useState(false)
  const [rtl, setRTL] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [expanded, setExpanded] = useState<string[]>([])
  const [retried, setRetried] = useState(false)
  const shared: TreeNode = retried
    ? { id: 'shared', label: 'Shared', children: [{ id: 'team', label: 'Team' }] }
    : { id: 'shared', label: 'Shared', error: 'Could not load folders' }
  return (
    <DemoFrame maxWidth={480} gap={12}>
      <XStack gap={8} flexWrap="wrap">
        <Button testID="tree-look" onPress={() => setSystem(!system)}>
          {system ? 'Shared look' : 'System look'}
        </Button>
        <Button testID="tree-direction" onPress={() => setRTL(!rtl)}>
          {rtl ? 'Left to right' : 'Right to left'}
        </Button>
      </XStack>
      <Text testID="tree-selection">{'Selected ' + (selected.join(', ') || 'none')}</Text>
      <Tree
        label="Folders"
        testID="folders"
        native={system}
        direction={rtl ? 'rtl' : 'ltr'}
        locale={rtl ? 'ar-EG-u-nu-arab' : 'en'}
        nodes={[inbox, shared, { id: 'archive', label: 'Archive' }]}
        multiple
        value={selected}
        onValueChange={setSelected}
        expanded={expanded}
        onExpandedChange={setExpanded}
        onRetry={(id) => {
          if (id === 'shared') setRetried(true)
        }}
      />
    </DemoFrame>
  )
}

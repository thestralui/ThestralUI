import { Check, ChevronRight } from '@thestralui/local-icons'
import { useContext, type ComponentProps } from 'react'
import { ListItem, ListItemAccessoryContext, Separator, YGroup } from 'thestralui'

function RowChevron(props: ComponentProps<typeof ChevronRight>) {
  const isAccessory = useContext(ListItemAccessoryContext)
  return <ChevronRight {...props} aria-hidden={isAccessory} />
}

export function ListItemFixture() {
  return (
    <YGroup role="list">
      <ListItem
        role="listitem"
        icon={Check}
        iconAfter={RowChevron}
        title="Record one"
        subTitle={<ListItem.Subtitle>Review available</ListItem.Subtitle>}
        bg="background hover:background-hover"
      />
      <Separator aria-hidden />
      <ListItem role="listitem" title="Record two" subTitle="Awaiting review" />
    </YGroup>
  )
}

import {
  ListItemFrame,
  ListItemIcon,
  ListItemText,
  ListItemTitle,
  ListItemSubtitle,
} from 'thestralui/list-item'
import { SurfaceFrame } from 'thestralui/surface'
import { Check } from 'thestralui/icons'

export function ListItemSurfaceFixture() {
  return (
    <SurfaceFrame testID="receipt">
      <ListItemFrame>
        <ListItemIcon>
          <Check />
        </ListItemIcon>
        <ListItemTitle>Receipt</ListItemTitle>
        <ListItemSubtitle>Paid</ListItemSubtitle>
        <ListItemText>Order 712</ListItemText>
      </ListItemFrame>
    </SurfaceFrame>
  )
}

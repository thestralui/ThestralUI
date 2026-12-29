import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { createBaseMenu } from '@thestralui/ui/components/overlays/menu/create-menu'
import { styled } from 'thestralui/styling'

import { Menu } from '@thestralui/ui/components/overlays/menu/index'

createBaseMenu()

// The behavior factory takes no frame overrides.
type NoArguments<T extends []> = T
export type MenuFactoryArguments = NoArguments<Parameters<typeof createBaseMenu>>

styled(Menu.Content, {
  backgroundColor: 'background',
  borderRadius: '4',
  padding: '3',
})

styled(Menu.Item, {
  paddingHorizontal: '3',
  backgroundColor: 'focus:background-focus',
})

styled(ContextMenu.Content, {
  backgroundColor: 'background',
  borderWidth: 1,
})

;<Menu.Content backgroundColor="background" borderRadius="4" padding="3" />
;<Menu.Group gap="2" />
;<Menu.Label color="color" />
;<Menu.Item paddingHorizontal="3" paddingVertical="2" />
;<Menu.ItemTitle color="color" />
;<Menu.ItemSubtitle color="colorFaint" />
;<Menu.ItemIcon width="2" height="2" />
;<Menu.ItemIndicator marginLeft="auto" />
;<Menu.Separator height={1} backgroundColor="border-color" />
;<Menu.Arrow backgroundColor="background" />
;<Menu.ScrollView maxHeight={300}>content</Menu.ScrollView>

;<ContextMenu.Content backgroundColor="background" borderRadius="4" padding="3" />
;<ContextMenu.Group gap="2" />
;<ContextMenu.Label color="color" />
;<ContextMenu.Item paddingHorizontal="3" paddingVertical="2" />
;<ContextMenu.ItemTitle color="color" />
;<ContextMenu.ItemSubtitle color="colorFaint" />
;<ContextMenu.ItemIcon width="2" height="2" />
;<ContextMenu.ItemIndicator marginLeft="auto" />
;<ContextMenu.Separator height={1} backgroundColor="border-color" />
;<ContextMenu.Arrow backgroundColor="background" />

import { style, styled, withStaticProperties } from 'thestralui/styling'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'

const TabsSkinFrame = styled(Tabs, {
  displayName: 'TabsSkinFrame',
  gap: '2',
  variants: {
    size: styled.dynamic<string | number>((size) => ({ minHeight: size })),
  },
})

const TabsSkinList = styled(Tabs.List, {
  displayName: 'TabsSkinList',
  borderRadius: '4',
})

const TabsSkinTab = styled(Tabs.Tab, {
  displayName: 'TabsSkinTab',
  padding: '3',
  backgroundColor: 'background',
})

const TabsSkinContent = styled(Tabs.Content, {
  displayName: 'TabsSkinContent',
  padding: '4',
})

const TabsSkin = withStaticProperties(TabsSkinFrame, {
  List: TabsSkinList,
  Tab: TabsSkinTab,
  Content: TabsSkinContent,
})

const activeStyle = style({ backgroundColor: 'background-press' })

export const TabsSkinTypeTest = () => (
  <TabsSkin defaultValue="one" size="4">
    <TabsSkin.List loop>
      <TabsSkin.Tab value="one" activeStyle={activeStyle}>
        One
      </TabsSkin.Tab>
      <TabsSkin.Tab value="two" disabled>
        Two
      </TabsSkin.Tab>
    </TabsSkin.List>
    <TabsSkin.Content value="one">First panel</TabsSkin.Content>
    <TabsSkin.Content value="two" forceMount>
      Second panel
    </TabsSkin.Content>
  </TabsSkin>
)

export const TabsPartsTypeTest = () => (
  <Tabs defaultValue="one" orientation="vertical" minHeight={32}>
    <Tabs.List disabled width={180}>
      <Tabs.Tab
        value="one"
        padding="2"
        onInteraction={(_type, layout) => layout?.width}
      />
    </Tabs.List>
    <Tabs.Content value="one" minHeight={120} />
  </Tabs>
)

type ActiveStyle = React.ComponentProps<typeof Tabs.Tab>['activeStyle']
type MustBeFalse<T extends false> = T
export type TabsRejectsPlainActiveStyle = MustBeFalse<
  { opacity: 0.5 } extends ActiveStyle ? true : false
>

import {
  Tabs as PackageTabs,
  TabsContent as PackageTabsContent,
  TabsContentFrame as PackageTabsContentFrame,
  TabsFrame as PackageTabsFrame,
  TabsList as PackageTabsList,
  TabsListFrame as PackageTabsListFrame,
  TabsProvider as PackageTabsProvider,
  TabsTab as PackageTabsTab,
  TabsTabFrame as PackageTabsTabFrame,
} from '@thestralui/ui/components/navigation/tabs/index'
import {
  Tabs as UiTabs,
  TabsContent as UiTabsContent,
  TabsContentFrame as UiTabsContentFrame,
  TabsFrame as UiTabsFrame,
  TabsList as UiTabsList,
  TabsListFrame as UiTabsListFrame,
  TabsProvider as UiTabsProvider,
  TabsTab as UiTabsTab,
  TabsTabFrame as UiTabsTabFrame,
} from 'thestralui/unstyled'
import {
  TabsContent as BundleTabsContent,
  TabsContentFrame as BundleTabsContentFrame,
  TabsFrame as BundleTabsFrame,
  TabsList as BundleTabsList,
  TabsListFrame as BundleTabsListFrame,
  TabsProvider as BundleTabsProvider,
  TabsTab as BundleTabsTab,
  TabsTabFrame as BundleTabsTabFrame,
  Text,
  useTabsContext,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Tabs: PackageTabs,
    TabsContent: PackageTabsContent,
    TabsContentFrame: PackageTabsContentFrame,
    TabsFrame: PackageTabsFrame,
    TabsList: PackageTabsList,
    TabsListFrame: PackageTabsListFrame,
    TabsProvider: PackageTabsProvider,
    TabsTab: PackageTabsTab,
    TabsTabFrame: PackageTabsTabFrame,
  },
  {
    label: 'UI',
    Tabs: UiTabs,
    TabsContent: UiTabsContent,
    TabsContentFrame: UiTabsContentFrame,
    TabsFrame: UiTabsFrame,
    TabsList: UiTabsList,
    TabsListFrame: UiTabsListFrame,
    TabsProvider: UiTabsProvider,
    TabsTab: UiTabsTab,
    TabsTabFrame: UiTabsTabFrame,
  },
  {
    label: 'Bundle',
    // The bundled frame already supplies the controller and context.
    Tabs: BundleTabsFrame,
    TabsContent: BundleTabsContent,
    TabsContentFrame: BundleTabsContentFrame,
    TabsFrame: null,
    TabsList: BundleTabsList,
    TabsListFrame: BundleTabsListFrame,
    TabsProvider: BundleTabsProvider,
    TabsTab: BundleTabsTab,
    TabsTabFrame: BundleTabsTabFrame,
  },
]

type Parts = (typeof variants)[number]

function MenuTabs({
  TabsList,
  TabsListFrame,
  TabsProvider,
  TabsTab,
  TabsTabFrame,
  TabsContent,
  TabsContentFrame,
}: Parts) {
  const context = useTabsContext()
  return (
    <>
      <TabsProvider {...context} activationMode="manual">
        <TabsList aria-label="Meal">
          <TabsListFrame orientation="horizontal" role="presentation" gap="2">
            {['Lunch', 'Dinner'].map((meal) => (
              <TabsTab key={meal} value={meal} asChild>
                <TabsTabFrame p="3" bg={meal === context.value ? 'color-5' : 'color-2'}>
                  <Text>{meal}</Text>
                </TabsTabFrame>
              </TabsTab>
            ))}
          </TabsListFrame>
        </TabsList>
      </TabsProvider>
      {[
        ['Lunch', 'Roasted tomato soup'],
        ['Dinner', 'Mushroom risotto'],
      ].map(([meal, dish]) => (
        <TabsContent key={meal} value={meal} asChild>
          <TabsContentFrame p="3">
            <Text>{dish}</Text>
          </TabsContentFrame>
        </TabsContent>
      ))}
    </>
  )
}

export function TabsDemoFixture() {
  return (
    <DemoVariants title="Weekly menu" variants={variants}>
      {(parts) => {
        const { Tabs, TabsFrame } = parts
        const menu = <MenuTabs {...parts} />
        return (
          <Tabs defaultValue="Lunch" asChild={!!TabsFrame}>
            {TabsFrame ? <TabsFrame gap="2">{menu}</TabsFrame> : menu}
          </Tabs>
        )
      }}
    </DemoVariants>
  )
}

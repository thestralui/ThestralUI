import {
  ListItemContext as PackageListItemContext,
  ListItemFrame as PackageListItemFrame,
  ListItemSubtitle as PackageListItemSubtitle,
  ListItemText as PackageListItemText,
  ListItemTitle as PackageListItemTitle,
} from '@thestralui/ui/components/data-display/list-item/index'
import {
  ListItemContext as UiListItemContext,
  ListItemFrame as UiListItemFrame,
  ListItemSubtitle as UiListItemSubtitle,
  ListItemText as UiListItemText,
  ListItemTitle as UiListItemTitle,
} from 'thestralui/unstyled'
import {
  ListItemContext as BundleListItemContext,
  ListItemFrame as BundleListItemFrame,
  ListItemSubtitle as BundleListItemSubtitle,
  ListItemText as BundleListItemText,
  ListItemTitle as BundleListItemTitle,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    ListItemContext: PackageListItemContext,
    ListItemFrame: PackageListItemFrame,
    ListItemSubtitle: PackageListItemSubtitle,
    ListItemText: PackageListItemText,
    ListItemTitle: PackageListItemTitle,
  },
  {
    label: 'UI',
    ListItemContext: UiListItemContext,
    ListItemFrame: UiListItemFrame,
    ListItemSubtitle: UiListItemSubtitle,
    ListItemText: UiListItemText,
    ListItemTitle: UiListItemTitle,
  },
  {
    label: 'Bundle',
    ListItemContext: BundleListItemContext,
    ListItemFrame: BundleListItemFrame,
    ListItemSubtitle: BundleListItemSubtitle,
    ListItemText: BundleListItemText,
    ListItemTitle: BundleListItemTitle,
  },
]

export function ListItemDemoFixture() {
  return (
    <DemoVariants title="Train departures" variants={variants}>
      {({
        ListItemContext,
        ListItemFrame,
        ListItemSubtitle,
        ListItemText,
        ListItemTitle,
      }) => (
        <YStack render="ul" p={0}>
          {[
            { city: 'Brighton', platform: 2, time: '09:15' },
            { city: 'Cambridge', platform: 4, time: '09:40' },
          ].map(({ city, platform, time }, index) => (
            <ListItemContext.Provider
              key={city}
              color={index === 0 ? 'color' : 'color-11'}
            >
              <ListItemFrame p="3" gap="3" bg={index === 0 ? 'color-3' : 'background'}>
                <YStack gap="1" flex={1}>
                  <ListItemTitle cursor="auto" fontWeight="600">
                    {city}
                  </ListItemTitle>
                  <ListItemSubtitle cursor="auto">Platform {platform}</ListItemSubtitle>
                </YStack>
                <ListItemText cursor="auto" flexGrow={0}>
                  {time}
                </ListItemText>
              </ListItemFrame>
            </ListItemContext.Provider>
          ))}
        </YStack>
      )}
    </DemoVariants>
  )
}

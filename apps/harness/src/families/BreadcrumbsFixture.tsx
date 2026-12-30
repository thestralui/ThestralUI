import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'
import { Theme, YStack } from 'thestralui'

export function BreadcrumbsFixture() {
  return (
    <YStack gap="5">
      <Theme name="brand">
        <Breadcrumbs
          accessibilityLabel="موقع الدليل"
          dir="rtl"
          size="sm"
          items={[{ label: 'المكتبة', href: '/library' }, { label: 'الطيور' }]}
        />
      </Theme>
      <Breadcrumbs
        accessibilityLabel="Guide location"
        maxItems={3}
        size="lg"
        items={[
          { label: 'Library', href: '/library' },
          { label: 'Field guides', href: '/guides' },
          { label: 'Birds', href: '/guides/birds' },
          { label: 'Wetlands' },
        ]}
      />
    </YStack>
  )
}

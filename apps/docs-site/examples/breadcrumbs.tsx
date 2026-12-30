import { Breadcrumbs } from '@thestralui/private-ui/breadcrumbs'

export const summary = 'Follow the path from the documentation home to this component.'
export const variants =
  'Set maxItems to keep long trails compact. Open the ellipsis to visit an ancestor that is hidden from the trail.'
export const accessibility =
  'The last item identifies the current page. Give the trail a distinct label when the page has multiple navigation landmarks.'

export default function Example() {
  return (
    <Breadcrumbs
      accessibilityLabel="Component location"
      maxItems={3}
      items={[
        { label: 'Home', href: '/' },
        { label: 'Documentation', href: '/docs/' },
        { label: 'Components', href: '/docs/components/' },
        { label: 'Breadcrumbs' },
      ]}
    />
  )
}

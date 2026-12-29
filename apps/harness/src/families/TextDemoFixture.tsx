import { Text as CoreText } from 'thestralui/styling'
import { Text as HostText } from 'thestralui/react-native-web'
import {
  Em as GuideEm,
  H1 as GuideH1,
  H2 as GuideH2,
  H3 as GuideH3,
  H4 as GuideH4,
  H5 as GuideH5,
  H6 as GuideH6,
  Heading as GuideHeading,
  Span as GuideSpan,
  Strong as GuideStrong,
} from '@thestralui/ui/components/typography/text/index'
import {
  Em as UIEm,
  H1 as UIH1,
  H2 as UIH2,
  H3 as UIH3,
  H4 as UIH4,
  H5 as UIH5,
  H6 as UIH6,
  Heading as UIHeading,
  Span as UISpan,
  Strong as UIStrong,
  Text as UIText,
} from 'thestralui/unstyled'
import {
  Em as BundleEm,
  H1 as BundleH1,
  H2 as BundleH2,
  H3 as BundleH3,
  H4 as BundleH4,
  H5 as BundleH5,
  H6 as BundleH6,
  Heading as BundleHeading,
  Span as BundleSpan,
  Strong as BundleStrong,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function TextDemoFixture() {
  return (
    <DemoVariants
      title="Field guide typography"
      variants={[
        {
          label: 'Package',
          H1: GuideH1,
          H2: GuideH2,
          H3: GuideH3,
          H4: GuideH4,
          H5: GuideH5,
          H6: GuideH6,
          Heading: GuideHeading,
          Em: GuideEm,
          Strong: GuideStrong,
          Span: GuideSpan,
          Body: CoreText,
        },
        {
          label: 'UI',
          H1: UIH1,
          H2: UIH2,
          H3: UIH3,
          H4: UIH4,
          H5: UIH5,
          H6: UIH6,
          Heading: UIHeading,
          Em: UIEm,
          Strong: UIStrong,
          Span: UISpan,
          Body: UIText,
        },
        {
          label: 'Bundle',
          H1: BundleH1,
          H2: BundleH2,
          H3: BundleH3,
          H4: BundleH4,
          H5: BundleH5,
          H6: BundleH6,
          Heading: BundleHeading,
          Em: BundleEm,
          Strong: BundleStrong,
          Span: BundleSpan,
          Body: HostText,
        },
      ]}
    >
      {({ H1, H2, H3, H4, H5, H6, Heading, Em, Strong, Span, Body }) => (
        <YStack gap="2">
          <H1 size="8">Seabirds</H1>
          <H2 size="7">Atlantic coast</H2>
          <H3 size="6">Cliff colonies</H3>
          <H4 size="5">Auks</H4>
          <H5 size="4">Atlantic puffin</H5>
          <H6 size="3">Breeding plumage</H6>
          <Body>
            <Strong>Look for </Strong>
            <Span>
              a bright bill and <Em>white cheeks</Em>.
            </Span>
          </Body>
          <Heading size="4" aria-level={2}>
            Observation notes
          </Heading>
          <Body>Keep well away from nesting burrows.</Body>
        </YStack>
      )}
    </DemoVariants>
  )
}

import '@thestralui/core/reset.css'

import { Text, ThestralUIProvider, Theme, View } from '@thestralui/core'
import { styled, View as TailwindView } from '@thestralui/tailwind'
import { LinearGradient } from '@thestralui/linear-gradient'
import { ThemeUpdate } from 'thestralui'

import config from './thestralui.config'
import { HmrCandidate } from './HmrCandidate'

// The hybrid Vite fixture deliberately mixes a core style with a Tailwind
// class in both orders so the test can observe which declaration wins.
const hybridColor = { backgroundColor: 'dark9' } satisfies Pick<
  React.ComponentProps<typeof View>,
  'backgroundColor'
>

const ScannerOwnedFrame = styled(TailwindView, 'grid grid-cols-[77px]', {
  displayName: 'ScannerOwnedFrame',
})

export const Root = () => {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View flexDirection="column" flex={1} alignItems="center" justifyContent="center">
        <Text render="h1">Hello world</Text>
        <Theme name="dark">
          <ThemeUpdate background="rgb(12, 34, 56)">
            <View id="theme-update-production" backgroundColor="$background" />
          </ThemeUpdate>
        </Theme>
        <View id="receipt-flattened" debug="verbose" padding={10} />
        <View
          id="receipt-runtime"
          debug="verbose"
          disableOptimization
          backgroundColor="red"
        />
        <View
          id="receipt-dropped"
          debug="verbose"
          backgroundColor="native:red ios:green"
        />
        <TailwindView id="hybrid-cascade" {...hybridColor} className="bg-blue-500 p-4">
          <Text>Tailwind wins after ThestralUI</Text>
        </TailwindView>
        <TailwindView
          id="hybrid-forward-late-prop"
          className="bg-blue-500"
          {...hybridColor}
        >
          <Text>ThestralUI wins when authored later</Text>
        </TailwindView>
        <TailwindView
          id="hybrid-grid"
          data-state="open"
          className="@container grid w-[400px] grid-cols-2 gap-3 backdrop-blur-sm data-[state=open]:opacity-75 [&>span]:text-red-500"
        >
          <Text id="hybrid-arbitrary-child">Arbitrary child selector</Text>
          <TailwindView
            id="hybrid-container-child"
            className="grid grid-cols-1 translate-x-[13px] @[320px]:grid-cols-3"
          />
        </TailwindView>
        <ScannerOwnedFrame id="hybrid-scanner-owned" />
        <HmrCandidate />
        <LinearGradient
          zIndex={-1}
          position="absolute"
          inset={0}
          colors={['red', 'blue']}
        />
      </View>
    </ThestralUIProvider>
  )
}

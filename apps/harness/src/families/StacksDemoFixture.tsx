import { View } from 'thestralui/react-native-web'
import {
  ButtonNestingContext,
  YStack,
  ZStack,
} from '@thestralui/ui/components/layout/stack/index'
import {
  ButtonNestingContext as UIContext,
  YStack as UIColumn,
  ZStack as UILayers,
} from 'thestralui/unstyled'
import { useState } from 'react'
import {
  Button,
  ButtonNestingContext as BundleContext,
  Text,
  YStack as BundleColumn,
  ZStack as BundleLayers,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function StacksDemoFixture() {
  const [saved, setSaved] = useState(false)
  return (
    <DemoVariants
      title="Featured trail"
      variants={[
        {
          label: 'Package',
          Nesting: ButtonNestingContext,
          Column: YStack,
          Layers: ZStack,
        },
        { label: 'UI', Nesting: UIContext, Column: UIColumn, Layers: UILayers },
        {
          label: 'Bundle',
          Nesting: BundleContext,
          Column: BundleColumn,
          Layers: BundleLayers,
        },
      ]}
    >
      {({ Nesting, Column, Layers }) => (
        <Column gap="3">
          <Layers height={100}>
            <View bg="color-3" position="absolute" inset={0} borderRadius="3" />
            <Text p="3">Clifftop walk · 5 km</Text>
            <Text position="absolute" right="3" bottom="3">
              {saved ? 'On your list' : 'Easy'}
            </Text>
          </Layers>
          <View
            role="button"
            aria-pressed={saved}
            onPress={() => setSaved(!saved)}
            tabIndex={0}
          >
            <Nesting.Provider value={true}>
              <Button>{saved ? 'Remove walk' : 'Save walk'}</Button>
            </Nesting.Provider>
          </View>
        </Column>
      )}
    </DemoVariants>
  )
}

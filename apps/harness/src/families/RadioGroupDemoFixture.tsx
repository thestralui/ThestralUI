import {
  RadioGroupContext as PackageRadioGroupContext,
  RadioGroupFrame as PackageRadioGroupFrame,
  RadioGroupIndicatorFrame as PackageRadioGroupIndicatorFrame,
  RadioGroupItemContext as PackageRadioGroupItemContext,
  RadioGroupItemFrame as PackageRadioGroupItemFrame,
} from '@thestralui/ui/components/forms/radio-group/index'
import {
  RadioGroupContext as UiRadioGroupContext,
  RadioGroupFrame as UiRadioGroupFrame,
  RadioGroupIndicatorFrame as UiRadioGroupIndicatorFrame,
  RadioGroupItemContext as UiRadioGroupItemContext,
  RadioGroupItemFrame as UiRadioGroupItemFrame,
} from 'thestralui/unstyled'
import {
  RadioGroupContext as BundleRadioGroupContext,
  RadioGroupFrame as BundleRadioGroupFrame,
  RadioGroupIndicatorFrame as BundleRadioGroupIndicatorFrame,
  RadioGroupItemContext as BundleRadioGroupItemContext,
  RadioGroupItemFrame as BundleRadioGroupItemFrame,
  RadioGroup,
  RadioGroupItem,
  RadioGroupIndicator,
  Label,
  Text,
  XStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Root: RadioGroup,
    RadioGroupContext: PackageRadioGroupContext,
    RadioGroupFrame: PackageRadioGroupFrame,
    RadioGroupIndicatorFrame: PackageRadioGroupIndicatorFrame,
    RadioGroupItemContext: PackageRadioGroupItemContext,
    RadioGroupItemFrame: PackageRadioGroupItemFrame,
  },
  {
    label: 'UI',
    Root: RadioGroup,
    RadioGroupContext: UiRadioGroupContext,
    RadioGroupFrame: UiRadioGroupFrame,
    RadioGroupIndicatorFrame: UiRadioGroupIndicatorFrame,
    RadioGroupItemContext: UiRadioGroupItemContext,
    RadioGroupItemFrame: UiRadioGroupItemFrame,
  },
  {
    label: 'Bundle',
    // The bundled frame includes the controller and the row layout.
    Root: BundleRadioGroupFrame,
    RadioGroupContext: BundleRadioGroupContext,
    RadioGroupFrame: null,
    RadioGroupIndicatorFrame: BundleRadioGroupIndicatorFrame,
    RadioGroupItemContext: BundleRadioGroupItemContext,
    RadioGroupItemFrame: BundleRadioGroupItemFrame,
  },
]

type Parts = (typeof variants)[number]

function Fares({
  RadioGroupContext,
  RadioGroupItemContext,
  RadioGroupItemFrame,
  RadioGroupIndicatorFrame,
}: Parts) {
  return (
    <>
      {['Economy', 'Business'].map((name) => (
        <XStack key={name} items="center" gap="2">
          <RadioGroupItem value={name} id={'fare-' + name} aria-label={name} asChild>
            <RadioGroupItemFrame
              width={30}
              height={30}
              borderWidth={1}
              borderRadius={15}
              borderColor="color"
            >
              <RadioGroupItemContext.Consumer>
                {({ checked }) => (
                  <RadioGroupIndicator forceMount asChild>
                    <RadioGroupIndicatorFrame
                      width={14}
                      height={14}
                      borderRadius={7}
                      opacity={checked ? 1 : 0}
                      bg="color"
                    />
                  </RadioGroupIndicator>
                )}
              </RadioGroupItemContext.Consumer>
            </RadioGroupItemFrame>
          </RadioGroupItem>
          <Label htmlFor={'fare-' + name}>{name}</Label>
        </XStack>
      ))}
      <RadioGroupContext.Consumer>
        {({ value }) => (
          <Text>
            {value === 'Business' ? 'Lounge access included' : 'Standard boarding'}
          </Text>
        )}
      </RadioGroupContext.Consumer>
    </>
  )
}

export function RadioGroupDemoFixture() {
  return (
    <DemoVariants title="Choose a travel class" variants={variants}>
      {(parts) => {
        const { Root, RadioGroupFrame } = parts
        const fares = <Fares {...parts} />
        return (
          <Root defaultValue="Economy" aria-label="Travel class" gap="3">
            {RadioGroupFrame ? (
              <RadioGroupFrame gap="3" orientation="vertical">
                {fares}
              </RadioGroupFrame>
            ) : (
              fares
            )}
          </Root>
        )
      }}
    </DemoVariants>
  )
}

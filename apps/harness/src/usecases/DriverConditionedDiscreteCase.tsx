import { View, styled } from 'thestralui/styling'

const DiscreteSample = styled(View, {
  name: 'DiscreteSample',
  width: 120,
  height: 120,
  borderWidth: 3,
  borderColor: 'black',
  backgroundColor: 'red',
  cursor: 'default',
  borderStyle: 'solid',
  opacity: 1,
  transition: '1000ms',
})

export function DriverConditionedDiscreteCase() {
  return (
    <View padding={32}>
      <DiscreteSample
        data-testid="box"
        opacity="1 hover:0.3"
        borderStyle="solid hover:dashed"
        cursor="default hover:pointer"
      />
    </View>
  )
}

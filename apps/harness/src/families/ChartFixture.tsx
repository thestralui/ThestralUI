import { YStack } from 'thestralui'
import { Chart, type ChartProps } from 'thestralui/chart'
import { Chart as FixedChart } from 'thestralui/chart/same-style'

const week: ChartProps = {
  label: 'Cash flow',
  xAxisLabel: 'Day',
  yAxisLabel: 'Dollars',
  mark: 'bar',
  data: [
    { label: 'Mon', value: -8, valueLabel: '−$8' },
    { label: 'Tue', value: 4, valueLabel: '$4' },
    { label: 'Wed', value: 9, valueLabel: '$9' },
    { label: 'Thu', value: -1, valueLabel: '−$1' },
  ],
}

export function ChartFixture() {
  return (
    <YStack gap={20}>
      <Chart
        {...week}
        testID="flow"
        native={false}
        summary="Wednesday had the largest gain."
      />
      <Chart {...week} testID="weekly" label="Weekly balance" native mark="area" />
      <FixedChart
        {...week}
        label="الرصيد"
        mark="line"
        testID="balance"
        direction="rtl"
        yAxisPosition="trailing"
      />
    </YStack>
  )
}

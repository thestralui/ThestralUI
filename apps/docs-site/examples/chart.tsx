import { Chart } from 'thestralui/chart'

export const summary = 'Compare one series across a set of categories.'
export const variants =
  'Choose bars, a line, a filled area or separate points. The axis can sit on either side.'
export const accessibility =
  'Inspect a value with the arrow keys or open the full data table.'

export default function Example() {
  return (
    <Chart
      label="New subscribers"
      summary="Friday brought the most signups."
      xAxisLabel="Day"
      yAxisLabel="Subscribers"
      mark="bar"
      data={[
        { label: 'Mon', value: 14 },
        { label: 'Tue', value: 27 },
        { label: 'Wed', value: 23 },
        { label: 'Thu', value: 31 },
        { label: 'Fri', value: 42 },
      ]}
    />
  )
}

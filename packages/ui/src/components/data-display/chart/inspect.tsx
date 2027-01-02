import { useState } from 'react'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isWeb } from '../../../runtime/environment'
import { numberFormat, numericSequence } from '../../../runtime/numberFormat.model'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import type { ChartProps } from './chart.model'
import type { Series } from './projection.model'

type WindowProps = {
  start: number
  size: number
  total: number
  locale?: string
  system: boolean
  move: (start: number) => void
}

export function Interval({ start, size, total, system, locale, move }: WindowProps) {
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const type = useControlTypography('caption')
  if (total <= size) return null
  const f = numberFormat({}, locale)
  return (
    <View
      gap={8}
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
    >
      <Button native={system} disabled={!start} onPress={() => move(start - size)}>
        {previous}
      </Button>
      <Text {...type.text} color="color" direction="ltr">
        {numericSequence(
          `${f.format(start + 1)}–${f.format(Math.min(start + size, total))} / ${f.format(total)}`
        )}
      </Text>
      <Button
        native={system}
        disabled={start + size >= total}
        onPress={() => move(start + size)}
      >
        {next}
      </Button>
    </View>
  )
}

export function DataDisclosure({
  points,
  system,
  label,
  xAxisLabel,
  yAxisLabel,
  locale,
  testID,
}: Pick<ChartProps, 'label' | 'xAxisLabel' | 'yAxisLabel' | 'locale' | 'testID'> & {
  points: Series['points']
  system: boolean
}) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(0)
  const show = useLeafMessage('chart.showData', 'Show data')
  const hide = useLeafMessage('chart.hideData', 'Hide data')
  const type = useControlTypography('body')
  const header = useControlTypography('label')
  const start = Math.min(page, Math.floor((points.length - 1) / 50) * 50)
  return (
    <View gap={10}>
      <Button
        variant="bordered"
        alignSelf="flex-start"
        native={system}
        testID={testID && testID + '-disclosure'}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
      >
        {open ? hide : show}
      </Button>
      {open && (
        <>
          <View
            role={isWeb ? 'table' : 'list'}
            aria-label={label}
            accessible={false}
            gap={8}
          >
            <View flexDirection="row" gap={12} role={isWeb ? 'row' : undefined}>
              <Text
                flex={1}
                {...header.text}
                color="color"
                role={isWeb ? 'columnheader' : undefined}
              >
                {xAxisLabel}
              </Text>
              <Text
                flex={1}
                {...header.text}
                color="color"
                role={isWeb ? 'columnheader' : undefined}
              >
                {yAxisLabel}
              </Text>
            </View>
            {points.slice(start, start + 50).map((point, index) => (
              <View
                key={index}
                flexDirection="row"
                gap={12}
                accessible={!isWeb}
                borderTopWidth={1}
                borderColor="border-color"
                paddingTop={8}
                role={isWeb ? 'row' : 'listitem'}
              >
                <Text
                  flex={1}
                  {...type.text}
                  color="color"
                  role={isWeb ? 'rowheader' : undefined}
                >
                  {point.label}
                </Text>
                <Text
                  flex={1}
                  {...type.text}
                  color="color"
                  direction="ltr"
                  role={isWeb ? 'cell' : undefined}
                >
                  {point.valueLabel}
                </Text>
              </View>
            ))}
          </View>
          <Interval
            size={50}
            total={points.length}
            start={start}
            move={setPage}
            locale={locale}
            system={system}
          />
        </>
      )}
    </View>
  )
}

import { CloseMark } from '../../media/icon/control-symbol'
import { Fragment, useState, type ReactNode } from 'react'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ScrollView } from '../../layout/scroll-view/scroll-view.parts'
import type { PickedAsset } from './asset.types'

type ListProps = {
  assets: readonly PickedAsset[]
  system: boolean
  disabled: boolean
  readOnly: boolean
  locale?: string
  remove(id: string): void
  preview?(asset: PickedAsset): ReactNode
}

function Selection({
  asset,
  index,
  focus,
  options,
}: {
  asset: PickedAsset
  index: number
  focus(index: number): void
  options: ListProps
}) {
  const { system, locale, disabled, readOnly, remove, preview } = options
  const digits = numberFormat({}, locale ?? pageLanguage?.())
  const bytes = numberFormat(
    { style: 'unit', unit: 'byte', unitDisplay: 'short' },
    locale ?? pageLanguage?.()
  )
  const fallback = useLeafMessage('pick.unnamed', 'File {index}', {
    index: digits.format(index + 1),
  })
  const name = '\u2068' + (asset.name || fallback) + '\u2069'
  const action = useLeafMessage('pick.remove', 'Remove {name}', { name })
  const caption = useControlTypography('footnote')
  return (
    <View
      flexDirection="row"
      alignItems="center"
      gap={12}
      padding={10}
      role="listitem"
      aria-posinset={index + 1}
      aria-setsize={options.assets.length}
    >
      <View flex={1} minWidth={0} gap={4}>
        {preview?.(asset)}
        <Text userSelect="text" overflowWrap="anywhere">
          {name}
        </Text>
        {asset.bytes !== null && (
          <Text {...caption.text}>{bytes.format(asset.bytes)}</Text>
        )}
      </View>
      {!readOnly && (
        <Button
          native={system}
          aria-label={action}
          accessibilityLabel={action}
          disabled={disabled}
          onFocus={() => focus(index)}
          onBlur={() => focus(-1)}
          onPress={() => remove(asset.id)}
        >
          <CloseMark />
        </Button>
      )}
    </View>
  )
}

export function SelectionList(options: ListProps) {
  const { assets } = options
  const [active, focus] = useState(-1)
  const { rows, tail, scrollProps, lastVisible } = useListWindow(
    assets,
    active,
    options.preview ? 152 : 72
  )
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  return (
    <View borderColor="border-color" borderWidth={1} borderRadius={12} overflow="hidden">
      <ScrollView {...scrollProps} role="list" flexGrow={0}>
        {rows.map(({ index, gap, onLayout }) => (
          <Fragment key={assets[index].id}>
            {gap > 0 && <View height={gap} />}
            <View onLayout={onLayout}>
              <Selection
                asset={assets[index]}
                index={index}
                focus={focus}
                options={options}
              />
            </View>
          </Fragment>
        ))}
        {tail > 0 && <View height={tail} />}
      </ScrollView>
      {assets.length > 50 && (
        <View flexDirection="row" flexWrap="wrap" gap={8}>
          <Button
            native={options.system}
            disabled={lastVisible < 50}
            onPress={() => focus(Math.max(0, lastVisible - 50))}
          >
            {previous}
          </Button>
          <Button
            native={options.system}
            disabled={lastVisible === assets.length - 1}
            onPress={() => focus(Math.min(assets.length - 1, lastVisible + 50))}
          >
            {next}
          </Button>
        </View>
      )}
    </View>
  )
}

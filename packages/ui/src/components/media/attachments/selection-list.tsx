import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { useListWindow } from '../../../behaviors/collection/window'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { ScrollView } from '../../layout/scroll-view/scroll-view.parts'
import { CloseMark } from '../../media/icon/control-symbol'
import type { PickedAsset } from './asset.types'
import { AttachmentIcon } from './attachment-icon'

type ListProps = {
  assets: readonly PickedAsset[]
  system: boolean
  disabled: boolean
  readOnly: boolean
  locale?: string
  remove(id: string): void
  preview?(asset: PickedAsset): ReactNode
  add?: ReactNode
}

const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte']
function fileSize(bytes: number, locale?: string) {
  const scale = Math.min(units.length - 1, Math.floor(Math.log10(Math.max(1, bytes)) / 3))
  // Some phone formatters ignore fraction limits when a unit is present.
  const amount = Math.round((bytes / 1000 ** scale) * 10) / 10
  return numberFormat({ style: 'unit', unit: units[scale], unitDisplay: 'short' }, locale)
    .format(amount)
    .replace(/KB$/, 'kB')
    .replace(/\bbytes?\b/, 'B')
    .replace(/(\d)([kMGT]?B)$/, '$1 $2')
}

function Selection({
  stacked,
  index,
  focus,
  options,
}: {
  stacked: boolean
  index: number
  focus(index: number): void
  options: ListProps
}) {
  const { assets, disabled, readOnly, remove, preview } = options
  const asset = assets[index]
  const locale = options.locale ?? pageLanguage?.()
  const fallback = useLeafMessage('pick.unnamed', 'File {index}', {
    index: numberFormat({}, locale).format(index + 1),
  })
  const name = '\u2068' + (asset.name || fallback) + '\u2069'
  const action = useLeafMessage('pick.remove', 'Remove {name}', { name })
  const caption = useControlTypography('footnote')
  const size = asset.bytes !== null && (
    <Text
      color="color"
      {...caption.text}
      flexShrink={1}
      alignSelf="flex-start"
      dir="auto"
    >
      {fileSize(asset.bytes, locale)}
    </Text>
  )
  const fileIcon = !preview && (
    <View backgroundColor="color/8" padding={8} borderRadius={10}>
      <AttachmentIcon name="file" />
    </View>
  )
  const dismiss = !readOnly && (
    <Button
      native={false}
      variant="quiet"
      padding={0}
      minWidth={48}
      minHeight={48}
      flexShrink={0}
      aria-label={action}
      accessibilityLabel={action}
      disabled={disabled}
      onFocus={() => focus(index)}
      onBlur={() => focus(-1)}
      onPress={() => remove(asset.id)}
    >
      <View
        width={28}
        height={28}
        borderRadius={14}
        backgroundColor={preview ? 'background' : 'transparent'}
        alignItems="center"
        justifyContent="center"
      >
        <CloseMark size={18} />
      </View>
    </Button>
  )
  return (
    <View
      flex={1}
      minWidth={0}
      flexDirection={stacked ? 'column' : 'row'}
      alignItems={stacked ? 'stretch' : 'center'}
      gap={stacked ? 6 : 12}
      padding={preview ? 0 : 10}
      role="listitem"
      aria-posinset={index + 1}
      aria-setsize={assets.length}
    >
      {preview ? (
        <View position="relative">
          {preview(asset)}
          {dismiss && (
            <View position="absolute" top={3} insetInlineEnd={3}>
              {dismiss}
            </View>
          )}
        </View>
      ) : (
        !stacked && fileIcon
      )}
      <View flex={stacked ? undefined : 1} minWidth={0} gap={4}>
        <Text color="color" userSelect="text" overflowWrap="anywhere">
          {name}
        </Text>
        {stacked && !preview ? (
          <View flexDirection="row" gap={12} alignItems="center">
            {fileIcon}
            <View flex={1}>{size}</View>
            {dismiss}
          </View>
        ) : (
          size
        )}
      </View>
      {!stacked && dismiss}
    </View>
  )
}

export function SelectionList(options: ListProps) {
  const { assets, preview, add } = options
  const [active, focus] = useState(-1)
  const { fontScale } = useWindowDimensions()
  const [width, setWidth] = useState(326)
  const tileWidth = 166 * Math.max(1, Math.min(2, fontScale))
  const columns = preview ? Math.max(1, Math.floor((width + 6) / tileWidth)) : 1
  // Window complete rows, keeping the last, partial row and its add button mounted
  // so the Field always has a focus target, even for a large selection.
  const groups = useMemo(
    () =>
      columns === 1
        ? assets
        : assets.filter((_, i) => i % columns === 0 && i + columns <= assets.length),
    [assets, columns]
  )
  const { rows, tail, scrollProps, lastVisible } = useListWindow(
    groups,
    Math.floor(active / columns),
    preview ? 176 : 72,
    preview ? 400 : 288
  )
  const previous = useLeafMessage('kit.previous', 'Previous')
  const next = useLeafMessage('kit.next', 'Next')
  const last = Math.min(assets.length - 1, (lastVisible + 1) * columns - 1)
  function row(start: number) {
    return Array.from({ length: columns }, (_, offset) => {
      const index = start + offset
      return index < assets.length ? (
        <Selection
          key={'asset-' + assets[index].id}
          stacked={!!preview || fontScale >= 1.5}
          index={index}
          focus={focus}
          options={options}
        />
      ) : (
        <View key={offset} flex={1} minWidth={0}>
          {index === assets.length && add}
        </View>
      )
    })
  }
  return (
    <View
      borderColor="border-color"
      borderWidth={preview ? 0 : 1}
      borderRadius={preview ? 0 : 12}
      overflow="hidden"
      onLayout={
        preview ? ({ nativeEvent }) => setWidth(nativeEvent.layout.width) : undefined
      }
    >
      <ScrollView
        {...scrollProps}
        role="list"
        flexGrow={0}
        contentContainerStyle={preview ? { padding: 3 } : undefined}
      >
        {rows.map(({ index, gap, onLayout }) => (
          <Fragment key={groups[index].id}>
            {gap > 0 && <View height={gap} />}
            <View
              onLayout={onLayout}
              flexDirection="row"
              gap={12}
              paddingBottom={preview ? 12 : 0}
            >
              {row(index * columns)}
            </View>
          </Fragment>
        ))}
        {tail > 0 && <View height={tail} />}
        {(add || assets.length % columns !== 0) && (
          <View flexDirection="row" gap={12}>
            {row(groups.length * columns)}
          </View>
        )}
      </ScrollView>
      {assets.length > 50 && (
        <View flexDirection="row" flexWrap="wrap" gap={8}>
          <Button
            native={options.system}
            disabled={last < 50}
            onPress={() => focus(Math.max(0, last - 50))}
          >
            {previous}
          </Button>
          <Button
            native={options.system}
            disabled={last >= groups.length * columns - 1}
            onPress={() => focus(Math.min(groups.length * columns - 1, last + 50))}
          >
            {next}
          </Button>
        </View>
      )}
    </View>
  )
}

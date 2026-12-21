import { isAndroid } from '@thestralui/core'
import { useDirection } from '@thestralui/use-direction'
import { useRef, useState } from 'react'
import { I18nManager, type NativeSyntheticEvent } from 'react-native'
import { TouchPageIndicator } from './TouchPageIndicator.native'
import { loadGlassModules } from './nativeModules'
import { useSystemAccent } from './nativeAppearance'
import { pageRange, type PageIndicatorProps } from './pageIndicatorModel'

const { NativePageControl } = loadGlassModules()

export function PageIndicator(props: PageIndicatorProps) {
  const { total, index, visible } = pageRange(props.count, props.page)
  return total < 2 ? null : (
    <VisiblePageIndicator {...props} count={total} page={index} visible={visible} />
  )
}

function VisiblePageIndicator({
  visible,
  ...props
}: PageIndicatorProps & { visible: number }) {
  const accent = useSystemAccent()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const latest = useRef(0)
  const [acknowledged, setAcknowledged] = useState(0)
  // A recycled carousel must start with its own native selection revision.
  if (!NativePageControl)
    return (
      <TouchPageIndicator
        key={isAndroid ? props.testID : undefined}
        {...props}
        direction={direction}
      />
    )
  return (
    <NativePageControl
      accessible={false}
      compact={props.compact ?? false}
      controlLabel={props.accessibilityLabel}
      controlAccent={accent}
      controlValue={props.valueText}
      controlID={props.testID}
      count={props.count}
      page={props.page}
      selectionRevision={acknowledged}
      direction={direction}
      onPageChange={({
        nativeEvent: { page, revision = latest.current + 1 },
      }: NativeSyntheticEvent<{ page: number; revision?: number }>) => {
        if (revision <= latest.current) return
        latest.current = revision
        setAcknowledged(revision)
        if (Number.isInteger(page) && page >= 0 && page < props.count) {
          props.onPageChange(page)
        }
      }}
      style={{ width: Math.max(44, visible * 16 + (props.compact ? 0 : 32)), height: 44 }}
    />
  )
}

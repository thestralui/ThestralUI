import { getNativeCapabilities } from '@thestralui/constants'
import { useDirection } from '@thestralui/use-direction'
import { useRef, useState } from 'react'
import { I18nManager, type NativeSyntheticEvent } from 'react-native'
import { TouchPageIndicator } from './TouchPageIndicator.native'
import { loadGlassModules } from './nativeModules'
import { pageRange, type PageIndicatorProps } from './pageIndicatorModel'

const { NativePageControl } = loadGlassModules()

export function PageIndicator(props: PageIndicatorProps) {
  const { total, index } = pageRange(props.count, props.page)
  return total < 2 ? null : <VisiblePageIndicator {...props} count={total} page={index} />
}

function VisiblePageIndicator(props: PageIndicatorProps) {
  const [size, setSize] = useState<{ width: number; height: number }>()
  const direction = useDirection(props.direction, I18nManager.isRTL ? 'rtl' : 'ltr')
  const latest = useRef(0)
  const [acknowledged, setAcknowledged] = useState(0)
  // A recycled carousel must start with its own native selection revision.
  if (getNativeCapabilities().platform === 'android')
    return <TouchPageIndicator key={props.testID} {...props} direction={direction} />
  if (!NativePageControl) return null
  return (
    <NativePageControl
      accessible={false}
      compact={props.compact}
      controlLabel={props.accessibilityLabel}
      onPageSize={({
        nativeEvent: { width, height },
      }: NativeSyntheticEvent<{ width: number; height: number }>) =>
        setSize({ width, height })
      }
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
      style={[size ?? { width: 44, height: 44 }, props.style]}
    />
  )
}

import * as renderList from '../../../../packages/integrations/rendering/legend-list/src/list'
import { FastList } from '@thestralui/fast-list'
import { startFrameObserver } from '@thestralui/helpers-thestralui/performance'
import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'thestralui'
import { FlatList, Pressable, RowView } from './fastListBenchControl'

const rows = Array.from({ length: 1000 }, (_, i) => `Row ${i + 1}`)
const rowHeight = 48
const viewportHeight = 384
const distance = rows.length * rowHeight - viewportHeight
const scrollMs = 2000

type Trial = { kind: 'FastList' | 'FlatList'; run: number }
type ListHandle = {
  scrollToOffset: (args: { offset: number; animated: boolean }) => void
}

function MeasureList({ kind, run }: Trial) {
  const list = useRef<ListHandle | null>(null)
  const [start, setStart] = useState<number>()
  const [mountMs, setMountMs] = useState<number>()
  const [frameDrops, setFrameDrops] = useState<number>()

  // Start the mount clock after the previous list has finished unmounting.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setStart(performance.now()))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (mountMs === undefined) return
    let drops = 0
    let firstFrame: number | undefined
    let frame: number
    const stop = startFrameObserver((event) => {
      drops += event.droppedFrames
    })
    function scroll(timestamp: number) {
      firstFrame ??= timestamp
      const progress = Math.min(1, (timestamp - firstFrame) / scrollMs)
      list.current?.scrollToOffset({ offset: distance * progress, animated: false })
      if (progress < 1) {
        frame = requestAnimationFrame(scroll)
      } else {
        frame = requestAnimationFrame(() => {
          stop()
          setFrameDrops(drops)
        })
      }
    }
    frame = requestAnimationFrame(scroll)
    return () => {
      cancelAnimationFrame(frame)
      stop()
    }
  }, [mountMs])

  if (start === undefined) return null
  const props = {
    data: rows,
    keyExtractor: (item: string) => item,
    ref: (value: ListHandle | null) => {
      list.current = value
    },
    renderItem: ({ item, index }: { item: string; index: number }) => (
      <RowView
        style={{ height: rowHeight }}
        onLayout={
          index === 0
            ? () => {
                const elapsed = performance.now() - start
                setMountMs((ms) => ms ?? elapsed)
              }
            : undefined
        }
      >
        <Text>{item}</Text>
      </RowView>
    ),
  }
  return (
    <>
      <View style={{ height: viewportHeight }}>
        {kind === 'FlatList' ? (
          <FlatList
            {...props}
            getItemLayout={(_, index) => ({
              index,
              length: rowHeight,
              offset: index * rowHeight,
            })}
          />
        ) : (
          <FastList
            renderList={renderList}
            {...props}
            estimatedItemSize={rowHeight}
            getFixedItemSize={() => rowHeight}
            ItemSeparatorComponent={null}
          />
        )}
      </View>
      {mountMs !== undefined && frameDrops !== undefined && (
        <Text testID={`result-${kind}-${run}`}>
          {mountMs.toFixed(2)} ms, {frameDrops} missed JS frames
        </Text>
      )}
    </>
  )
}

export function FastListBench() {
  const [trial, setTrial] = useState<Trial>()
  return (
    <View>
      {(['FastList', 'FlatList'] as const).map((kind) => (
        <Pressable
          key={kind}
          accessibilityRole="button"
          accessibilityLabel={kind}
          style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          onPress={() => setTrial((last) => ({ kind, run: (last?.run ?? 0) + 1 }))}
        >
          <Text>{kind}</Text>
        </Pressable>
      ))}
      {trial && <MeasureList key={trial.run} {...trial} />}
    </View>
  )
}

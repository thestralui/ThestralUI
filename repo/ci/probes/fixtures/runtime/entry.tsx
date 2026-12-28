import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FlatList } from 'react-native'
import { Button, Input, Text, Theme, ThestralUIProvider, View } from 'thestralui'
import config from '../../../../../apps/harness/src/thestralui.config'
import { MotionLinkedBenchmarkCase } from '../../../../../apps/harness/src/usecases/MotionLinkedBenchmarkCase'
import { StressPage } from '../../../../../apps/harness/src/usecases/StressPage'

const rows = Array.from({ length: 5000 }, (_, index) => `Event ${index + 1}`)
const rowHeight = 32

function Catalog() {
  const [query, setQuery] = useState('')
  const [dark, setDark] = useState(false)
  const [pressed, setPressed] = useState(false)
  const matches = rows.filter((row) => row.includes(query))
  return (
    <Theme name={dark ? 'dark' : 'light'}>
      <Button id="theme" onPress={() => setDark(!dark)}>
        Switch theme
      </Button>
      <View id="theme-swatch" backgroundColor="background" width={20} height={20} />
      <Button
        id="press"
        backgroundColor={pressed ? '#080' : '#800'}
        onPress={() => setPressed(!pressed)}
      >
        Change color
      </Button>
      <Input id="search" value={query} onChangeText={setQuery} />
      <output id="matches">{matches.length}</output>
      <div style={{ height: 256, display: 'flex', flexDirection: 'column' }}>
        <FlatList
          testID="catalog"
          data={matches}
          keyExtractor={(item) => item}
          getItemLayout={(_, index) => ({
            length: rowHeight,
            offset: rowHeight * index,
            index,
          })}
          initialNumToRender={10}
          windowSize={3}
          renderItem={({ item }) => (
            <Text data-catalog-row={item} height={rowHeight}>
              {item}
            </Text>
          )}
        />
      </div>
      <StressPage />
    </Theme>
  )
}

function Bench() {
  const [open, setOpen] = useState(false)
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button id="mount" onPress={() => setOpen(!open)}>
        Toggle StressPage
      </Button>
      {open && <Catalog />}
      <MotionLinkedBenchmarkCase />
    </ThestralUIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<Bench />)

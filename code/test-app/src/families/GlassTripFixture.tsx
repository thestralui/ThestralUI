import { SystemSymbol } from '@thestralui/glass/native'
import { Chart, Gauge, WebView, PageIndicator } from '@thestralui/glass/native'
import {
  LivePhoto,
  Map,
  SystemServiceButton,
  chooseLivePhoto,
} from '@thestralui/glass/native'
import { useState } from 'react'
import { Button, Paragraph, YStack, isWeb } from 'thestralui'

const stops = ['Station', 'Museum', 'Gardens']
const center = { latitude: 51.5, longitude: -0.12 }

export function GlassTripFixture() {
  const [page, setPage] = useState(0)
  const [showMap, setShowMap] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [pass, setPass] = useState(false)
  return (
    <YStack gap="3" {...(isWeb && { maxHeight: '100%', overflow: 'auto' })}>
      <SystemSymbol name="tram" size={20}>
        <Paragraph>Tram</Paragraph>
      </SystemSymbol>
      <PageIndicator
        accessibilityLabel="Trip stop"
        count={stops.length}
        page={page}
        onPageChange={setPage}
      />
      <Paragraph>{stops[page]}</Paragraph>
      <Gauge label="Trip progress" value={page} min={0} max={stops.length - 1} />
      <Chart
        label="Walk times"
        xAxisLabel="Stop"
        yAxisLabel="Minutes"
        mark="bar"
        data={[
          { label: 'Museum', value: 8 },
          { label: 'Gardens', value: 12 },
        ]}
      />
      <WebView
        title="Trip guide"
        height={isWeb ? 240 : undefined}
        source={{
          html: '<h1>Walking directions</h1><p>Leave through the east exit.</p>',
        }}
      />
      <Button onPress={() => setShowMap((visible) => !visible)}>
        {showMap ? 'Hide map' : 'Show map'}
      </Button>
      {showMap && (
        <Map
          label="Trip map"
          center={center}
          markers={[{ id: 'station', title: 'Station', ...center }]}
        />
      )}
      <Button onPress={async () => setPhoto(await chooseLivePhoto())}>
        Choose trip photo
      </Button>
      {photo && (
        <LivePhoto
          source={{ identifier: photo }}
          label="Trip photo"
          poster={<Paragraph>Trip photo</Paragraph>}
        />
      )}
      <SystemServiceButton
        kind="appleWallet"
        onPress={() => setPass(true)}
        fallback={<Button onPress={() => setPass(true)}>Show transit pass</Button>}
      />
      {pass && <Paragraph>Transit pass for the day route</Paragraph>}
    </YStack>
  )
}

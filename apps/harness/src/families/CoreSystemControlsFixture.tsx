import {
  getNativeCapabilities,
  isWeb,
  SystemCard,
  SystemControlFrame,
  SystemDisclosure,
  SystemEmpty,
  SystemLabel,
  SystemListItem,
  SystemProgress,
  SystemSeparator,
  SystemShape,
  SystemTabs,
  SystemTextPlaceholder,
} from 'thestralui/styling'
import { useId, useState } from 'react'

const filters = [
  { label: 'All', value: 'all' },
  { label: 'Remaining', value: 'remaining' },
]

export function CoreSystemControlsFixture({
  status,
}: { status?: 'loading' | 'empty' } = {}) {
  const filterId = useId()
  const chargerId = useId()
  const [filter, setFilter] = useState('all')
  const [expanded, setExpanded] = useState(true)
  const [packed, setPacked] = useState(false)
  const showCharger = filter === 'all' || !packed
  if (status) {
    const message = status === 'loading' ? 'Loading items' : 'No items to pack'
    if (isWeb) return <p role="status">{message}</p>
    const { modules } = getNativeCapabilities()
    const components = modules.ThestralComponents
    return (
      <SystemControlFrame>
        {components?.systemShapes && (
          <SystemShape
            configuration={{ circle: true }}
            style={{ width: 12, height: 12 }}
          />
        )}
        <SystemLabel text="Packing list" typography="bodyLarge" heading />
        {status === 'loading' && components?.textRedaction ? (
          <SystemTextPlaceholder
            configuration={{ label: message }}
            style={{ height: 22 }}
          />
        ) : status === 'empty' && components?.contentUnavailable ? (
          <SystemEmpty
            configuration={{ title: message, symbol: 'backpack' }}
            style={{ height: 160 }}
          />
        ) : (
          <SystemLabel text={message} />
        )}
      </SystemControlFrame>
    )
  }
  // The platform hosts render nothing on web. The browser owns the controls there.
  if (isWeb) {
    return (
      <section>
        <label htmlFor={filterId}>Show items</label>
        <select
          id={filterId}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          {filters.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <details
          open={expanded}
          onToggle={(event) => setExpanded(event.currentTarget.open)}
        >
          <summary style={{ minHeight: 24 }}>Packing list</summary>
          <progress aria-label="Packed items" value={packed ? 1 : 0} max={1} />
          {showCharger && (
            <div>
              <input
                id={chargerId}
                type="checkbox"
                checked={packed}
                onChange={() => setPacked(!packed)}
              />
              <label htmlFor={chargerId}>Charger</label>
            </div>
          )}
        </details>
      </section>
    )
  }
  return (
    <SystemCard variant="outlined">
      <SystemControlFrame style={{ padding: 16 }}>
        <SystemTabs
          label="Show items"
          options={filters}
          value={filter}
          onValueChange={setFilter}
        />
        <SystemDisclosure
          component="Collapsible"
          label="Packing list"
          expanded={expanded}
          onPress={() => setExpanded(!expanded)}
        />
        {expanded && (
          <>
            <SystemProgress label="Packed items" value={packed ? 1 : 0} />
            <SystemSeparator />
            {showCharger && (
              <SystemListItem
                title="Charger"
                checked={packed}
                accessory={packed ? 'checkmark' : 'none'}
                onPress={() => setPacked(!packed)}
              />
            )}
          </>
        )}
      </SystemControlFrame>
    </SystemCard>
  )
}

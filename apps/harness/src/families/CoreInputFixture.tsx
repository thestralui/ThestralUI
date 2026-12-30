import { ControlInput, LayoutMeasurementController } from 'thestralui/styling'
import { useId, useState } from 'react'

export function CoreInputFixture() {
  const id = useId()
  const [enabled, setEnabled] = useState(false)
  return (
    <LayoutMeasurementController disable>
      <div role="group" aria-label="Notification controls">
        <ControlInput component="Checkbox" value={enabled} label="Notifications" />
        <input
          id={id}
          type="checkbox"
          style={{ appearance: 'auto' }}
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        <label htmlFor={id}>Notifications</label>
      </div>
    </LayoutMeasurementController>
  )
}

import { ControlInput, LayoutMeasurementController } from '@thestralui/core'
import { useState } from 'react'

export function CoreInputFixture() {
  const [enabled, setEnabled] = useState(false)
  return (
    <LayoutMeasurementController disable>
      <div role="group" aria-label="Notification controls">
        <ControlInput component="Checkbox" value={enabled} label="Notifications" />
        <label>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          Notifications
        </label>
      </div>
    </LayoutMeasurementController>
  )
}

import { createRef } from 'react'
import type { ThestralUIElement } from '@thestralui/core'
import { ResponsiveGrid, type ResponsiveGridProps } from '@thestralui/stacks'

const measurement = { ref: createRef<ThestralUIElement>() } satisfies ResponsiveGridProps
;<ResponsiveGrid {...measurement} />

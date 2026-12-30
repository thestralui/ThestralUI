import { createRef } from 'react'
import type { ThestralUIElement } from 'thestralui/styling'
import {
  ResponsiveGrid,
  type ResponsiveGridProps,
} from '@thestralui/ui/components/layout/stack/index'

const measurement = { ref: createRef<ThestralUIElement>() } satisfies ResponsiveGridProps
;<ResponsiveGrid {...measurement} />

import type { ComponentProps, ComponentType, ReactElement } from 'react'
import type { DocumentHost } from '../../../../contracts/src/rendering/document'

export function renderDocument(
  Host: ComponentType<Record<string, unknown>>,
  props: ComponentProps<DocumentHost>,
  height: number
): ReactElement

import { createBreadcrumbs } from './breadcrumbs.parts'
import { destinationProps } from './destination.native'
import { Overflow } from './overflow.native'

export type { BreadcrumbItem, BreadcrumbsProps } from './breadcrumbs.types'
export const Breadcrumbs = createBreadcrumbs(Overflow, destinationProps)

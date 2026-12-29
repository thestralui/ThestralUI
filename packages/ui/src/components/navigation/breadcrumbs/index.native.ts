import { createBreadcrumbs } from './Breadcrumbs'
import { destinationProps } from './destination.native'
import { Overflow } from './Overflow.native'

export type { BreadcrumbItem, BreadcrumbsProps } from './types'
export const Breadcrumbs = createBreadcrumbs(Overflow, destinationProps)

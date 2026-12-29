import { createBreadcrumbs } from './breadcrumbs.parts'
import { destinationProps } from './destination'
import { Overflow } from './overflow'

export type { BreadcrumbItem, BreadcrumbsProps } from './breadcrumbs.types'
export const Breadcrumbs = createBreadcrumbs(Overflow, destinationProps)

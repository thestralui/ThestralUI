// The router consumes plain platform styles before a styled provider mounts.
// Keep its chrome on a shared four-point grid, in logical display points.
const unit = 4
export const navSpace = {
  pixel: unit / 4,
  half: unit / 2,
  one: unit,
  oneAndHalf: unit * 1.5,
  two: unit * 2,
  twoAndHalf: unit * 2.5,
  three: unit * 3,
  four: unit * 4,
  five: unit * 5,
  six: unit * 6,
  seven: unit * 7,
  portrait: unit * 8,
  disclosureGap: unit * 0.75,
  badgeInset: unit * 1.25,
  fieldInset: unit * 4.5,
  sidebarHeadingAfter: unit * 5.5,
} as const

export function halfExtent(extent: number) {
  return extent / 2
}

export const navRadius = {
  key: unit,
  small: unit * 2,
  field: unit * 2.25,
  badge: unit * 2.5,
  row: unit * 3,
  menu: unit * 4,
  action: unit * 6,
  capsule: unit * 6.5,
} as const

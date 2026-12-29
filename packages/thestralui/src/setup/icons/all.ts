import type { IconProps } from '@thestralui/ui/components/media/icon/themed-icon'
import * as icons from './named'

// a name -> component map of the complete set. it lives apart from the
// index so that importing a handful of icons never retains the whole set: a
// bundler that sees `Object.keys(ns)` on the index has to keep all of them.
// only reach this through a dynamic import().
export const allIcons: Record<string, (props: IconProps) => any> = icons

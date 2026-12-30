'use client'

import type { Icon } from '@thestralui/icons/icon'
import { themed, type IconProps } from '@thestralui/ui/components/media/icon/themed-icon'
import { memo, type ComponentProps, type JSX } from 'react'
import { Circle, Line, Path, Rect, Svg } from './vector'

/** Turn a 24 by 24 stroke drawing into a themed icon. */
export function createIcon(shapes: Icon): (props: IconProps) => JSX.Element {
  return themed(
    memo(function Icon(props: IconProps) {
      const {
        color = 'black',
        size = 24,
        ...otherProps
      } = props as ComponentProps<typeof Svg> & {
        color?: string
        size?: number
      }
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...otherProps}
        >
          {shapes.map(([kind, attributes], index) => {
            switch (kind) {
              case 'path':
                return <Path key={index} {...attributes} stroke={color} />
              case 'circle':
                return <Circle key={index} {...attributes} stroke={color} />
              case 'line':
                return <Line key={index} {...attributes} stroke={color} />
              default:
                return <Rect key={index} {...attributes} stroke={color} />
            }
          })}
        </Svg>
      )
    })
  )
}

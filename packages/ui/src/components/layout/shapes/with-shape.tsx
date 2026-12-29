import { createStyledHOC } from '../../../styling/createStyledHOC'
import { html } from '../../../styling/html/html'
import { useConfiguration } from '../../../styling/ComponentContext'
import type { SquareFrame, SquareProps } from './square'

export function withShape<T>(Frame: T, _circle: boolean): T {
  const Shape = Frame as typeof SquareFrame
  return createStyledHOC(
    Shape,
    (props: SquareProps, ref) => {
      const inline = useConfiguration().inText
      // A shape inside text must be phrasing content. Outside that context,
      // retain the stack host, including for derived components such as Avatar.
      return (
        <Shape
          {...(inline && { render: <html.span />, display: 'inline-flex' as const })}
          {...props}
          ref={ref}
        />
      )
    },
    { disableTheme: true }
  ) as T
}

import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { getTokens } from '../../../styling/config'
import { SystemShape } from '../../../styling/systemComponents'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeName } from '../../../styling/theme/useThemeName'
import type { SquareFrame, SquareProps } from './square'

// A standalone foreground shape can use the platform's fill and path. A
// content container or a styled surface still needs the stack's own clipping,
// children and custom theme colors.
export function withShape(Frame: typeof SquareFrame, circle: boolean) {
  return createStyledHOC(
    Frame,
    (props: SquareProps, ref) => {
      const theme = useThemeName()
      const palette = useTheme()
      // Only the stock neutral foreground represents the platform's own fill.
      // A custom light/dark palette or ThemeUpdate can change the color token.
      const neutral = getTokens().color?.[theme === 'dark' ? 'mauve-50' : 'mauve-950']
      if (
        (theme === 'light' || theme === 'dark') &&
        props.backgroundColor === 'color' &&
        neutral &&
        palette.color?.val === neutral.val &&
        props.children == null &&
        !props.asChild &&
        !props.render &&
        !props.transparent &&
        !props.theme &&
        !props.style &&
        props.borderRadius == null &&
        !('rounded' in props) &&
        getNativeCapabilities().modules.ThestralComponents?.systemShapes
      ) {
        return (
          <Frame
            {...props}
            ref={ref}
            backgroundColor="transparent"
            borderRadius={0}
            asChild
          >
            <SystemShape
              configuration={{
                circle: circle || !!props.circular,
                dark: theme === 'dark',
              }}
            />
          </Frame>
        )
      }
      return <Frame {...props} ref={ref} />
    },
    { disableTheme: true }
  ) as typeof Frame
}

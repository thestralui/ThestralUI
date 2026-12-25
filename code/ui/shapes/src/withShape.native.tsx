import {
  createStyledHOC,
  getNativeCapabilities,
  SystemShape,
  useThemeName,
} from '@thestralui/web'
import type { SquareFrame, SquareProps } from './Square'

// A standalone foreground shape can use the platform's fill and path. A
// content container or a styled surface still needs the stack's own clipping,
// children and custom theme colors.
export function withShape(Frame: typeof SquareFrame, circle: boolean) {
  return createStyledHOC(
    Frame,
    (props: SquareProps, ref) => {
      const theme = useThemeName()
      if (
        (theme === 'light' || theme === 'dark') &&
        props.backgroundColor === 'color' &&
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

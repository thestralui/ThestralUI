import { isIos } from '../../../runtime/environment'
import { useConfiguration } from '../../../styling/ComponentContext'
import {
  cloneElement,
  isValidElement,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { TextProps } from '../../../styling/ports/native-host'
import { ScrollView } from '../../layout/scroll-view'

type TitleProps = TextProps & { textAlign?: string; ellipsis?: boolean }

export function fitButtonTitle(children: ReactNode[]) {
  const title = children[0]
  if (
    !isIos ||
    children.length !== 1 ||
    !isValidElement<TitleProps>(title) ||
    typeof title.props.children !== 'string' ||
    title.props.textAlign !== 'center' ||
    title.props.ellipsis ||
    title.props.numberOfLines ||
    title.props.allowFontScaling === false
  )
    return children
  return <AccessibleTitle key={title.props.children} title={title} />
}

function AccessibleTitle({ title }: { title: ReactElement<TitleProps> }) {
  const { largeText } = useConfiguration()
  const [bounded, setBounded] = useState(false)
  if (!largeText) return title
  if (!bounded) {
    return cloneElement(title, {
      onTextLayout(event) {
        title.props.onTextLayout?.(event)
        const { lines } = event.nativeEvent
        // TextKit folds the hidden suffix into a full-width final fragment.
        // A centered last line with no remaining inset can be height-limited.
        if (lines.length > 1 && lines[lines.length - 1].x === 0) setBounded(true)
      },
    })
  }
  // Ask UIKit for intrinsic text height. Without overflow the viewport stays
  // still. Taps continue to reach the button, while a drag can reveal the rest.
  return (
    <ScrollView
      style={{ flexGrow: 1, flexShrink: 1 }}
      alwaysBounceVertical={false}
      disableScrollViewPanResponder
      keyboardShouldPersistTaps="always"
      scrollsToTop={false}
    >
      {title}
    </ScrollView>
  )
}

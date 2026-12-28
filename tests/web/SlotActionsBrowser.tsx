import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  ThestralUIProvider,
  Slot,
  Text,
  View,
  styled,
  createStyledHOC,
} from '@thestralui/core'
import { Button } from '../../code/ui/thestralui/src/components/Button'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
const Wrapped = styled(
  createStyledHOC(View, (props, ref) => <View {...props} ref={ref} />),
  { displayName: 'Wrapped' }
)
export const log: string[] = []
const report = (name: string) => () => {
  log.push(name)
}
export function show() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <View
          asChild
          onClick={report('click')}
          onMouseDown={report('start')}
          onMouseUp={report('end')}
        >
          <button type="button" id="direct">
            Next
          </button>
        </View>
        <View asChild onHoverIn={report('hover')} onHoverOut={report('leave')}>
          <div id="hover">Hover</div>
        </View>
        <Wrapped asChild onPress={report('wrapped')}>
          <button type="button" id="wrapped">
            Choose
          </button>
        </Wrapped>
        <Slot onPress={report('tap')} onLongPress={report('hold')} delayLongPress={125}>
          <button type="button" id="slot">
            Hold
          </button>
        </Slot>
        <View asChild onPress={report('choose')} accessibilityState={{ selected: true }}>
          <button type="button" id="selected" role="tab">
            Feed
          </button>
        </View>
        <span id="hint">Required</span>
        <span id="extra">Full name</span>
        <View asChild aria-describedby="hint">
          <input id="desc" aria-describedby="extra" />
        </View>
        <button type="button" aria-controls="controlled">
          Show
        </button>
        <View id="controlled" asChild>
          <div id="authored">More</div>
        </View>
        <View id="colorSource" backgroundColor="teal" />
        <View asChild backgroundColor="orange">
          <View id="colored" backgroundColor="teal">
            Sample
          </View>
        </View>
        <Text id="disabled" render="a" disabled {...{ href: '#unexpected' }}>
          Inactive
        </Text>
        <View
          id="surface"
          role="button"
          disabled
          onPress={report('wrong')}
          backgroundColor="red hover:blue press:green"
          width={118}
          height={26}
        >
          Deferred
        </View>
        <Button asChild>
          <a href="#one" id="one">
            Map
          </a>
        </Button>
        <Button render={<a href="#two" />} id="two">
          Trips
        </Button>
        <Button asChild disabled>
          <a href="#three" id="three">
            Unavailable
          </a>
        </Button>
        <Button render={<a href="#four" />} disabled id="four">
          Hidden route
        </Button>
        <View asChild {...{ href: '#five' }}>
          <Button id="five">Link</Button>
        </View>
        <View id="contact" onPressIn={report('contact')}>
          Touch
        </View>
      </ThestralUIProvider>
    )
  )
}

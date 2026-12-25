import { isWeb } from '@thestralui/constants'
import { Text, View, html, styled } from '@thestralui/core'
import { forwardRef, type ComponentProps, type ComponentType } from 'react'

const Action = styled(View, {
  render: 'button',
  cursor: 'pointer',
  padding: '4',
  borderRadius: '4',
  backgroundColor: 'background',
})
const Link = styled(html.a, {
  textDecorationLine: 'underline',
  color: isWeb ? 'blue-600 dark:blue-300' : 'blue-600',
})
const Navigation = styled(View, {
  render: 'nav',
  backgroundColor: 'background-hover',
  padding: '2',
})
const landmarks = [
  ['main', styled(View, { render: 'main', padding: '4', flex: 1 })],
  [
    'section',
    styled(View, {
      render: 'section',
      padding: '3',
      borderColor: 'border-color',
      borderWidth: 1,
    }),
  ],
  ['article', styled(View, { render: 'article', padding: '3' })],
  [
    'footer',
    styled(View, { render: 'footer', padding: '2', backgroundColor: 'background-press' }),
  ],
] as const
const Form = styled(View, { render: 'form', gap: '3' })
const Fields = styled(View, {
  render: 'fieldset',
  padding: '3',
  borderRadius: '2',
  borderWidth: 1,
  borderColor: 'border-color',
})
const Label = styled(Text, { render: 'label', fontSize: '3' })
const Heading = styled(Text, { render: 'h1', fontSize: '9', fontWeight: 'bold' })
const Subheading = styled(Text, { render: 'h2', fontSize: '7', fontWeight: 'bold' })
const List = styled(View, { render: 'ul', paddingLeft: '4' })
const Item = styled(View, { render: 'li', marginBottom: '2' })
const Override = styled(View, { backgroundColor: 'background', padding: '2' })
const LinkOverride: ComponentType<ComponentProps<typeof Override> & { href: string }> =
  Override
const FocusButton = forwardRef<HTMLButtonElement, ComponentProps<'button'>>(
  (props, ref) => <button type="button" {...props} ref={ref} data-custom-button="true" />
)

export function RenderPropCase() {
  return (
    <View testID="render-prop-container" gap="3" p="3">
      <Heading data-testid="styled-h1">Elements</Heading>
      <Navigation testID="styled-nav" data-testid="styled-nav">
        <Link href={isWeb ? '#' : undefined} data-testid="styled-anchor">
          Index
        </Link>
      </Navigation>
      <Subheading data-testid="styled-h2">Landmarks</Subheading>
      {landmarks.map(([tag, Element]) => (
        <Element key={tag} testID={`styled-${tag}`} data-testid={`styled-${tag}`}>
          <Text>{tag}</Text>
        </Element>
      ))}
      <Form data-testid="styled-form">
        <Fields data-testid="styled-fieldset">
          <Label data-testid="styled-label" htmlFor="test-input">
            Field
          </Label>
        </Fields>
      </Form>
      <List data-testid="styled-ul">
        {[1, 2].map((n) => (
          <Item data-testid={`styled-li-${n}`} key={n}>
            <Text>Item {n}</Text>
          </Item>
        ))}
      </List>
      <Action
        testID="styled-button"
        className="fixture-control"
        data-testid="styled-button"
      >
        <Text testID="styled-button-text">Action</Text>
      </Action>
      <LinkOverride data-testid="runtime-anchor" render="a" href="/test-link">
        <Text>Link override</Text>
      </LinkOverride>
      <Override className="fixture-control" data-testid="runtime-button" render="button">
        <Text>Button override</Text>
      </Override>
      {(['aside', 'section'] as const).map((tag) => (
        <View key={tag} data-testid={`view-as-${tag}`} render={tag} padding="2">
          <Text>{tag}</Text>
        </View>
      ))}
      {(['em', 'strong', 'span'] as const).map((tag) => (
        <Text key={tag} data-testid={`text-as-${tag}`} render={tag}>
          {tag}
        </Text>
      ))}
      <View
        data-testid="jsx-element-render"
        backgroundColor="blue-500"
        padding="3"
        render={
          <a href="/test-link" aria-label="Linked sample" data-jsx-element="true" />
        }
      >
        <Text color={isWeb ? 'color dark:black' : undefined}>Linked sample</Text>
      </View>
      <View
        className="fixture-control"
        data-testid="jsx-element-button"
        backgroundColor="green-500"
        padding="3"
        render={
          <button type="submit" aria-label="Submit sample" data-jsx-button="true" />
        }
      >
        <Text color={isWeb ? 'color dark:black' : undefined}>Submit sample</Text>
      </View>
      <View
        testID="function-render"
        className="fixture-control"
        data-testid="function-render"
        backgroundColor="red-500"
        padding="2"
        render={(props) =>
          isWeb ? (
            <FocusButton {...props} />
          ) : (
            <View {...props} aria-label="custom-button" />
          )
        }
      >
        <Text
          testID="function-render-text"
          color={isWeb ? 'color dark:black' : undefined}
        >
          Callback sample
        </Text>
      </View>
      <View
        testID="function-render-with-state"
        className="fixture-control"
        data-testid="function-render-with-state"
        padding="3"
        backgroundColor={
          isWeb
            ? 'purple-700 hover:purple-800 press:purple-900'
            : 'purple-700 press:purple-900'
        }
        render={(props, state) =>
          isWeb ? (
            <button
              type="button"
              {...props}
              data-hover={Boolean(state.hover)}
              data-press={Boolean(state.press)}
            />
          ) : (
            <View
              {...props}
              aria-description={`hover:${state.hover},press:${state.press}`}
            />
          )
        }
      >
        <Text testID="function-render-state-text" color="white">
          Pointer state
        </Text>
      </View>
    </View>
  )
}

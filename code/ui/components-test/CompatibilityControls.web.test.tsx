import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
} from '@thestralui/react-native-web'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(cleanup)

test('browser compatibility controls expose an editable, scrollable group of real controls', () => {
  const press = vi.fn()
  const change = vi.fn()
  const toggle = vi.fn()
  const view = render(
    <ScrollView testID="scroll">
      <Pressable testID="press" onPress={press} />
      <TextInput testID="input" onChangeText={change} />
      <Switch testID="switch" value={false} onValueChange={toggle} />
      <Image testID="picture" source={{ uri: '/picture.png' }} />
      <ActivityIndicator testID="loading" />
    </ScrollView>
  )
  const scroll = view.getByTestId('scroll')
  expect(typeof scroll.scrollTo).toBe('function')
  fireEvent.click(view.getByTestId('press'))
  expect(press).toHaveBeenCalledOnce()
  fireEvent.change(view.getByTestId('input'), { target: { value: 'edit' } })
  expect(change).toHaveBeenCalledWith('edit')
  fireEvent.click(view.getByRole('switch'))
  expect(toggle).toHaveBeenCalledWith(true)
  expect(scroll.contains(view.getByTestId('picture'))).toBe(true)
  expect(scroll.contains(view.getByRole('progressbar'))).toBe(true)
})

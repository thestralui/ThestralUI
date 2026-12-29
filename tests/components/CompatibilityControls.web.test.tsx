import './configure'
import { createRef, type ComponentRef } from 'react'
import { cleanup, fireEvent, render } from '@testing-library/react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
} from 'thestralui/react-native-web'
import { afterEach, expect, test, vi } from 'vitest'

afterEach(cleanup)

test('the browser StyleSheet adapter composes nested styles into a flat record', () => {
  expect(StyleSheet).toBeTypeOf('function')
  expect(StyleSheet.compose({ height: 2, width: 1 }, [{ width: 3 }])).toStrictEqual({
    height: 2,
    width: 3,
  })
})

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

test('browser refs point to the labeled hosts and update callers with real values', () => {
  const scrolling = createRef<ComponentRef<typeof ScrollView>>()
  const press = createRef<HTMLElement>()
  const input = createRef<HTMLTextAreaElement>()
  const toggle = createRef<HTMLElement>()
  const picture = createRef<HTMLElement>()
  const loading = createRef<HTMLElement>()
  const onScroll = vi.fn()
  const onText = vi.fn()
  const onChange = vi.fn()
  const onValue = vi.fn()
  const view = render(
    <ScrollView ref={scrolling} testID="scroll" onScroll={onScroll}>
      <Pressable ref={press} accessibilityLabel="Send" />
      <TextInput ref={input} multiline accessibilityLabel="Comment" onChange={onText} />
      <Switch
        ref={toggle}
        accessibilityLabel="Sound"
        value
        onChange={onChange}
        onValueChange={onValue}
      />
      <Image
        ref={picture}
        testID="picture"
        accessibilityLabel="Cover"
        source={{ uri: '/cover.png' }}
      />
      <ActivityIndicator ref={loading} accessibilityLabel="Loading" />
    </ScrollView>
  )
  const scroll = view.getByTestId('scroll')
  expect(scrolling.current?.getScrollableNode()).toBe(scroll)
  scrolling.current?.scrollTo({ y: 48, animated: false })
  fireEvent.scroll(scroll)
  expect(onScroll.mock.calls[0][0].nativeEvent.contentOffset.y).toBe(48)
  expect(press.current).toBe(view.getByRole('button', { name: 'Send' }))
  expect(input.current).toBe(view.getByRole('textbox', { name: 'Comment' }))
  expect(input.current?.tagName).toBe('TEXTAREA')
  fireEvent.change(input.current!, { target: { value: 'Line one\nLine two' } })
  expect(onText.mock.calls[0][0].nativeEvent.text).toBe('Line one\nLine two')
  const control = view.getByRole('switch', { name: 'Sound', checked: true })
  expect(toggle.current).toBe(control)
  fireEvent.keyDown(control, { key: ' ' })
  fireEvent.keyUp(control, { key: ' ' })
  expect(onValue).toHaveBeenCalledExactlyOnceWith(false)
  expect(onChange.mock.calls[0][0].nativeEvent.value).toBe(false)
  expect(control.getAttribute('aria-checked')).toBe('true')
  expect(picture.current).toBe(view.getByTestId('picture'))
  expect(view.getByRole('img', { name: 'Cover' }).getAttribute('src')).toBe('/cover.png')
  expect(loading.current).toBe(view.getByRole('progressbar', { name: 'Loading' }))
})

test('disabled browser controls reject presses, keyboard activation and edits', () => {
  const change = vi.fn()
  const view = render(
    <>
      <Pressable accessibilityState={{ disabled: true }} onPress={change} />
      <Switch disabled onChange={change} onValueChange={change} />
      <TextInput editable={false} onChangeText={change} onChange={change} />
      <TextInput disabled secureTextEntry testID="password" onChangeText={change} />
    </>
  )
  for (const element of [view.getByRole('button'), view.getByRole('switch')]) {
    expect(element.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(element)
    for (const key of ['Enter', ' ']) {
      fireEvent.keyDown(element, { key })
      fireEvent.keyUp(element, { key })
    }
  }
  const readOnly = view.getByRole('textbox')
  const password = view.getByTestId('password')
  expect(readOnly.hasAttribute('readonly')).toBe(true)
  expect(password.hasAttribute('disabled')).toBe(true)
  expect(password.getAttribute('type')).toBe('password')
  for (const field of [readOnly, password]) {
    fireEvent.change(field, { target: { value: 'edit' } })
  }
  expect(change).not.toHaveBeenCalled()
})

test('legacy calls with no arguments stay empty while JSX with empty props mounts real controls', () => {
  for (const control of [
    Pressable,
    ActivityIndicator,
    Switch,
    TextInput,
    ScrollView,
    Image,
  ]) {
    const empty: null = control()
    expect(empty).toBeNull()
  }
  const view = render(
    <>
      <Pressable />
      <TextInput />
      <ActivityIndicator />
      <Switch />
    </>
  )
  for (const role of ['button', 'textbox', 'progressbar', 'switch']) {
    expect(view.getByRole(role)).toBeTruthy()
  }
})

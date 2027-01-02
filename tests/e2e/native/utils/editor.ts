import { setTimeout as delay } from 'node:timers/promises'
import { expect as check } from '@jest/globals'
import { by, device, element, expect, waitFor } from 'detox'
import { runAdb, withSync } from './detox'
import { androidKeyboardVisible } from './keyboard'

export async function reveal(id: string) {
  const target = element(by.id(id))
  try {
    await expect(target).toBeVisible(70)
  } catch {
    const scroll = by.id('editor-scroll')
    await element(scroll).scrollTo('top')
    await waitFor(target)
      .toBeVisible(70)
      .whileElement(scroll)
      .scroll(140, 'down', 0.96, 0.42)
  }
}

// Send a separate key to the existing selection. Espresso's replaceText can
// reset the cursor to zero and would mask where the next typed digit lands.
export async function pressDigit(id: string, digit: number) {
  const editor = element(by.id(id))
  await expect(editor).toBeFocused()
  if (device.getPlatform() === 'android') {
    runAdb('shell', 'input', 'keyevent', 'KEYCODE_' + digit)
  } else {
    await withSync(() => editor.typeText(String(digit)))
  }
}

export async function backspace(id: string) {
  const editor = element(by.id(id))
  await expect(editor).toBeFocused()
  if (device.getPlatform() === 'android') {
    runAdb('shell', 'input', 'keyevent', 'KEYCODE_DEL')
  } else {
    await withSync(() => editor.tapBackspaceKey())
  }
}

// One replacement, so a refused proposal never commits an intermediate clear.
export async function paste(id: string, text: string) {
  const editor = element(by.id(id))
  await expect(editor).toBeFocused()
  await editor.replaceText(text)
}

export async function checkKeyboard(
  kind: 'number' | 'decimal' | 'phone' | 'text' | 'password',
  action?: 'done' | 'next'
) {
  if (device.getPlatform() === 'ios') {
    await waitFor(element(by.type('UIKeyboardImpl')).atIndex(0))
      .toExist()
      .withTimeout(3000)
    return
  }
  for (let i = 0; i < 20 && !androidKeyboardVisible(); i++) {
    await delay(100)
  }
  check(androidKeyboardVisible()).toBe(true)
  const ime = runAdb('shell', 'dumpsys', 'input_method')
  const info =
    /mCurrentTextBoxAttribute:\s+inputType=(0x[\da-f]+) imeOptions=(0x[\da-f]+)/i.exec(
      ime
    )
  if (!info) throw Error('No active Android editor')
  const type = Number(info[1])
  const inputClass = { number: 2, decimal: 2, phone: 3, text: 1, password: 1 }
  check(type & 15).toBe(inputClass[kind])
  if (kind === 'decimal') check(type & 0x2000).toBe(0x2000)
  if (kind === 'number') check(type & 0x2000).toBe(0)
  if (kind === 'password') check(type & 0x80).toBe(0x80)
  if (action) check(Number(info[2]) & 255).toBe(action === 'next' ? 5 : 6)
}

export async function checkAction(id: string, label: string) {
  const button = element(by.id(id))
  await expect(button).toBeVisible()
  await expect(element(by.label(label)).atIndex(0)).toBeVisible()
  // frame includes the expanded UIKit hit area. elementBounds measures only the face.
  const attributes = await button.getAttributes()
  if ('elements' in attributes) throw Error('Multiple actions named ' + label)
  const { frame } = attributes
  const density =
    device.getPlatform() === 'android'
      ? Number(runAdb('shell', 'wm', 'density').trim().split(' ').pop()) / 160
      : 1
  const minimum = device.getPlatform() === 'ios' ? 44 : 48
  check(Math.round(frame.height / density)).toBeGreaterThanOrEqual(minimum)
  check(Math.round(frame.width / density)).toBeGreaterThanOrEqual(minimum)
  return frame
}

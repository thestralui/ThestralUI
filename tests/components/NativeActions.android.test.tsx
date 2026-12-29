import './nativeMenuContracts'
import { mountPresentation } from './nativePresentationContracts'
import { getNativeCapabilities } from '@thestralui/constants'
import type { DialogResult } from '@thestralui/glass/action'
import { expect, test } from 'vitest'

test('the action hosts are mounted against Android', () => {
  expect(getNativeCapabilities().platform).toBe('android')
})

test.each(['alert', 'actionSheet'] as const)(
  'Material %s keeps the presented action identities and rejects disabled or newly inserted choices',
  async (kind) => {
    const { actions, alert, expectOnlyScreen } = await mountPresentation()
    const choices = [
      { id: 'save', title: 'Save', disabled: false },
      { id: 'delete', title: 'Delete', disabled: true },
    ]
    const pending = Promise.withResolvers<DialogResult>()
    alert.mockReturnValueOnce(pending.promise)
    const result = actions[kind]({ title: 'Trip', actions: choices })
    choices[0].id = 'replace'
    choices[1].disabled = false
    choices.push({ id: 'new', title: 'New', disabled: false })
    expect(alert.mock.calls[0][0].actions).toEqual([
      { id: 'save', title: 'Save', disabled: false },
      { id: 'delete', title: 'Delete', disabled: true },
    ])
    pending.resolve({ action: 'save', values: {} })
    await expect(result).resolves.toEqual({ action: 'save', values: {} })
    choices[1].disabled = true
    for (const action of ['delete', 'save']) {
      alert.mockResolvedValueOnce({ action, values: { city: 'hidden' } })
      await expect(actions[kind]({ title: 'Trip', actions: choices })).resolves.toEqual({
        action: null,
        values: {},
      })
    }
    expectOnlyScreen()
  }
)

test.each(['share', 'cancel', 'unmount'] as const)(
  'Material preview handles %s without a second chooser or an action from a departed screen',
  async (outcome) => {
    const { actions, alert, share, close, expectOnlyScreen } =
      await mountPresentation('dark')
    const response = Promise.withResolvers<DialogResult>()
    alert.mockReturnValueOnce(response.promise)
    share.mockResolvedValueOnce({ completed: true, activityType: 'copy' })
    const request = {
      direct: false,
      title: 'Trip',
      shareLabel: 'Send',
      cancelLabel: 'Go back',
      items: [
        { type: 'text' as const, value: 'Oslo' },
        { type: 'url' as const, value: 'outing://trip/1' },
      ],
      excludedActivityTypes: ['org.example/.Send'],
    }
    const result = actions.share(request)
    expect(alert).toHaveBeenCalledExactlyOnceWith(
      {
        title: 'Trip',
        message: 'Oslo\nouting://trip/1',
        actions: [
          { id: 'cancel', title: 'Go back', role: 'cancel' },
          { id: 'share', title: 'Send' },
        ],
      },
      false,
      true
    )
    expectOnlyScreen()
    expect(share).not.toHaveBeenCalled()
    request.items[0].value = 'Changed after preview'
    request.excludedActivityTypes.length = 0
    await expect(actions.share(request)).rejects.toThrow(/Another presentation is active/)
    if (outcome === 'unmount') await close()
    response.resolve({ action: outcome === 'cancel' ? 'cancel' : 'share', values: {} })
    if (outcome === 'share') {
      await expect(result).resolves.toEqual({ completed: true, activityType: 'copy' })
      expect(share).toHaveBeenCalledExactlyOnceWith('Trip', 'Oslo\nouting://trip/1', [
        'org.example/.Send',
      ])
    } else {
      await expect(result).resolves.toEqual({ completed: false, activityType: null })
      expect(share).not.toHaveBeenCalled()
    }
    expect(alert).toHaveBeenCalledOnce()
  }
)

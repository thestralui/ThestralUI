import assert from 'node:assert/strict'
import { mkdirSync, rmSync } from 'node:fs'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { save } from './admission'
import { captureTrial, type TrialRecord } from './android'
import { appId } from './build'
import { withDevice } from './device'
import { apkIdentity } from './identity'
import type { Policy } from './nightly'
import { observeRound } from './noise'
import { runProtocol } from './protocol'
import { approvalsFor, readRound, roleFor, roundPath, type Run } from './relative'

export async function collect(dir: string, run: Run, policy: Policy, serial?: string) {
  save(join(dir, 'session.json'), run)
  await withDevice(
    dir,
    async (device, h, pid) => {
      const installed = () =>
        device('shell', 'pm', 'list', 'packages', appId)
          .split(/\r?\n/)
          .includes('package:' + appId)
      assert.ok(!installed(), 'Refusing to replace an existing application')
      let installedHash: string | undefined
      let index = 0
      const seen = new Set<string>()
      try {
        const result = await runProtocol(
          run.mode,
          {
            report: (event) => console.log(JSON.stringify(event)),
            delay: async (ms) => {
              console.log('Waiting', ms, 'ms before retry')
              await sleep(ms)
            },
            capture: async (slot) => {
              const folder = roundPath(dir, ++index)
              mkdirSync(folder)
              save(join(folder, 'slot.json'), slot)
              try {
                const role = roleFor(slot)
                const app = run.apps[role]
                assert.ok(app)
                if (app.apkSha256 !== installedHash) {
                  if (installedHash) assert.equal(device('uninstall', appId), 'Success')
                  assert.match(device('install', join(dir, role + '.apk')), /Success/)
                  installedHash = app.apkSha256
                }
                assert.equal(device('shell', 'pm', 'clear', appId), 'Success')
                const location = device('shell', 'pm', 'path', appId).match(
                  /^package:(\/[^\n]+\/base\.apk)$/
                )?.[1]
                assert.ok(location, 'Expected one installed APK')
                const pulled = join(dir, 'installed.apk')
                device('pull', location, pulled)
                const verified = apkIdentity(pulled)
                rmSync(pulled)
                assert.equal(
                  verified.apkSha256,
                  app.apkSha256,
                  'Installed APK differs from built bytes'
                )
                const record: TrialRecord = {
                  role,
                  index: slot.index,
                  serial: h.serial,
                  bootId: h.bootId,
                  installedSha256: verified.apkSha256,
                  start: 0,
                  end: 0,
                  scales: [],
                  steps: [],
                }
                await observeRound(folder, pid, () =>
                  captureTrial(device, h, folder, record)
                )
                const round = readRound(folder, run, h, hostname(), slot, 0, seen)
                save(join(folder, 'result.json'), round)
                console.log(JSON.stringify({ index, slot, ...round }))
                return round
              } catch (error) {
                save(join(folder, 'failure.json'), { error: String(error) })
                throw error
              }
            },
          },
          approvalsFor(run, policy)
        )
        save(join(dir, 'measurements.json'), result)
      } finally {
        if (serial && installedHash && installed())
          assert.equal(device('uninstall', appId), 'Success')
      }
    },
    serial
  )
}

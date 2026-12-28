import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('S-06 checks the accessible name of each authored form control', () => {
  const root = mkdtempSync(join(tmpdir(), 'thestralui-form-label-'))
  const file = join(root, 'example.tsx')
  const config = join(root, 'oxlint.json')
  const head = `import React, { useId as newId } from 'react'
import { Input as Entry } from '@thestralui/input'
import { Label as Caption } from '@thestralui/label'
import * as T from 'thestralui'
import { Checkbox as ForeignCheckbox } from 'example-ui'
import { useId as otherId } from 'example-hooks'
export function Demo({ title, props }) {
  const id = newId()
  const thumbId = React.useId()
  const foreignId = otherId()
  return <>`
  const valid = [
    '<Entry aria-label={title} />',
    '<TextArea aria-labelledby="description" />',
    '<Select><Select.Trigger aria-label="Country" /></Select>',
    '<Select native="web" defaultValue="ny"><Select.Group><Select.Item value="ny"><Select.ItemText>New York</Select.ItemText></Select.Item></Select.Group></Select>',
    '<Select multiple native defaultValue={["ny"]}><Select.Group><Select.Item value="ny"><Select.ItemText>New York</Select.ItemText></Select.Item></Select.Group></Select>',
    '<T.Select value="ny"><T.Select.Trigger><T.Select.Value /></T.Select.Trigger><T.Select.Content><T.Select.Viewport><T.Select.Group><T.Select.Item value="ny"><T.Select.ItemText>New York</T.Select.ItemText></T.Select.Item></T.Select.Group></T.Select.Viewport></T.Select.Content></T.Select>',
    '<RadioGroup><T.RadioGroup.Item aria-label="Weekly" /></RadioGroup>',
    '<Switch labeledBy="enabled" />',
    '<Checkbox labelledBy="consent" />',
    '<RadioGroup.Item labelledBy="weekly" />',
    '<><Label htmlFor="country">Country</Label><T.Select id="country"><T.Select.Trigger /></T.Select></>',
    '<Select native><Select.Trigger /><Select.Group aria-label="Month" /></Select>',
    '<><Label htmlFor="year">Year</Label><Select native="web" id="year"><Select.Group /></Select></>',
    '<><Caption htmlFor="email">Email</Caption><T.Input id={"email"} /></>',
    '<><Entry id={id} /><Caption htmlFor={id}><span>Email</span></Caption></>',
    '<Slider><><label htmlFor={thumbId}>Volume</label><Slider.Thumb id={thumbId} /></></Slider>',
    '<FormField label="Name"><input /></FormField>',
    '<input type="hidden" />',
    '<Checkbox aria-hidden={true} />',
    '<Switch {...props} />',
    '<ForeignCheckbox />',
    '{((Entry) => <Entry />)(ForeignCheckbox)}',
  ]
  const invalid = [
    '<Entry />',
    '<TextArea aria-label=" " />',
    '<T.Select.Trigger aria-labelledby={undefined} />',
    '<Select defaultValue="ny"><Select.Trigger><Select.Icon /></Select.Trigger><Select.Item value="ny"><Select.ItemText>New York</Select.ItemText></Select.Item></Select>',
    '<Select defaultValue="ny"><Select.Trigger><Select.Value /></Select.Trigger><Select.Item value="la"><Select.ItemText>Los Angeles</Select.ItemText></Select.Item></Select>',
    '<Select native="web" defaultValue="ny"><Select.Group><Select.Item value="ny"><Select.ItemText> </Select.ItemText></Select.Item></Select.Group></Select>',
    '<Select native="web" value={title} defaultValue="ny"><Select.Group><Select.Item value="ny"><Select.ItemText>New York</Select.ItemText></Select.Item></Select.Group></Select>',
    '<Select multiple native defaultValue={[]}><Select.Group><Select.Item value="ny"><Select.ItemText>New York</Select.ItemText></Select.Item></Select.Group></Select>',
    '<Checkbox aria-hidden={false} />',
    '<Switch aria-label={null} />',
    '<RadioGroup.Item />',
    '<Slider />',
    '<Slider aria-label="Volume"><Slider.Thumb /></Slider>',
    '<input placeholder="Name" />',
    '<select />',
    '<textarea />',
    '<><Label htmlFor="different">Name</Label><Input id="missing" /></>',
    '<><Label htmlFor="empty"> </Label><Input id="empty" /></>',
    '<><Label htmlFor={foreignId}>Name</Label><Input id={foreignId} /></>',
    '<><Label htmlFor="many">One</Label><Label htmlFor="many">Two</Label><Input id="many" /></>',
    '<><Label htmlFor="duplicate">Name</Label><span id="duplicate" /><Input id="duplicate" /></>',
    '<FormField label="Name"><div><input /></div></FormField>',
    '<Input accessibilityLabel="Name" />',
    '<Switch labelledBy="enabled" />',
    '<Checkbox labeledBy="consent" />',
    '<><Label htmlFor="outer">Country</Label><Select id="outer"><Select.Trigger id="inner" /></Select></>',
    '<Select native="web"><Select.Trigger aria-label="Month" /><Select.Group /></Select>',
  ]
  const lint = (rows: string[]) => {
    writeFileSync(file, [head, ...rows, '</> }'].join('\n'))
    const result = spawnSync(
      join(import.meta.dir, '../../../node_modules/.bin/oxlint'),
      ['-c', config, '--threads=1', '--format', 'json', file],
      { cwd: root, encoding: 'utf8' }
    )
    if (result.error) throw result.error
    return result
  }
  try {
    writeFileSync(
      config,
      JSON.stringify({
        categories: { correctness: 'off' },
        jsPlugins: [join(import.meta.dir, 'form-control-label.mjs')],
        rules: { 'local/form-control-has-label': 'error' },
      })
    )
    const seeded = lint([...valid, ...invalid])
    expect(seeded.status, seeded.stdout + seeded.stderr).toBe(1)
    const { diagnostics } = JSON.parse(seeded.stdout)
    const lines = diagnostics.map(
      (entry: { code: string; labels: { span: { line: number } }[] }) => {
        expect(entry.code).toBe('local(form-control-has-label)')
        return entry.labels[0].span.line
      }
    )
    const start = head.split('\n').length + valid.length + 1
    expect(lines.sort((a: number, b: number) => a - b)).toEqual(
      invalid.map((_, i) => start + i)
    )
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}, 30_000)

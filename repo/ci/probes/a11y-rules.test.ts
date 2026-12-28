import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const invalid = {
  'alt-text': '<Image />',
  'anchor-ambiguous-text': '<a href="/docs">click here</a>',
  'anchor-has-content': '<Anchor href="/docs" />',
  'anchor-is-valid': '<a href="#">Read docs</a>',
  'aria-activedescendant-has-tabindex': '<div aria-activedescendant="item" />',
  'aria-props': '<div aria-lable="Menu" />',
  'aria-proptypes': '<div aria-hidden="invalid" />',
  'aria-role': '<div role="missing-role" />',
  'aria-unsupported-elements': '<meta aria-label="Metadata" />',
  'autocomplete-valid': '<Input autoComplete="invalid" aria-label="Name" />',
  'click-events-have-key-events': '<div onClick={act}>Open</div>',
  'control-has-associated-label': '<Button />',
  'heading-has-content': '<Stack render="h1" />',
  'html-has-lang': '<html />',
  'iframe-has-title': '<iframe />',
  'img-redundant-alt': '<img alt="Picture of the garden" />',
  'interactive-supports-focus': '<div role="button" onClick={act}>Open</div>',
  'label-has-associated-control': '<label>Name</label>',
  lang: '<html lang="" />',
  'media-has-caption': '<video src="demo.mp4" />',
  'mouse-events-have-key-events': '<div onMouseOver={act} />',
  'no-aria-hidden-on-focusable': '<button aria-hidden="true">Open</button>',
  'no-distracting-elements': '<marquee>Updates</marquee>',
  'no-interactive-element-to-noninteractive-role': '<button role="heading">Open</button>',
  'no-noninteractive-element-interactions': '<p onClick={act}>Open</p>',
  'no-noninteractive-element-to-interactive-role': '<li role="button">Open</li>',
  'no-redundant-roles': '<button role="button">Open</button>',
  'role-has-required-aria-props': '<div role="checkbox" aria-label="Enable" />',
  'role-supports-aria-props': '<h1 aria-checked="true">News</h1>',
  scope: '<div scope="col">Name</div>',
  'tabindex-no-positive': '<div tabIndex={2}>Open</div>',
}

test('all 31 accessibility rules report seeded violations as errors and honor the configured options', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'thestralui-a11y-rules-'))
  try {
    await Promise.all(
      Object.entries(invalid).map(([rule, element]) =>
        writeFile(join(folder, rule + '.tsx'), 'export default () => ' + element)
      )
    )
    await writeFile(
      join(folder, 'valid.tsx'),
      `export default () => <>
        <form onKeyDown={escape}><input aria-label="Name" /></form>
        <img onLoad={loaded} onError={failed} alt="" />
        <iframe title="Preview" onLoad={loaded} onError={failed} />
        <ul role="listbox" aria-label="Options"><li role="option" aria-selected>Choice</li></ul>
        <nav role="navigation">Menu</nav>
        <table><thead role="rowgroup"><tr><th scope="col">Name</th></tr></thead>
          <tbody role="rowgroup"><tr><td>Entry</td></tr></tbody></table>
        <Stack render="h1">Title</Stack>
        <Button>Open</Button><Anchor href="/docs">Read docs</Anchor><Image alt="" />
      </>`
    )
    const lint = spawnSync(
      join(import.meta.dir, '../../../node_modules/.bin/oxlint'),
      [
        '-c',
        join(import.meta.dir, 'a11y.oxlintrc.json'),
        '--disable-nested-config',
        '-f',
        'json',
        '.',
      ],
      { cwd: folder, encoding: 'utf8' }
    )
    expect(lint.error).toBeUndefined()
    expect(lint.status, lint.stderr || lint.stdout).toBe(1)
    const { diagnostics } = JSON.parse(lint.stdout) as {
      diagnostics: { code: string; filename: string; severity: string }[]
    }
    for (const rule of Object.keys(invalid)) {
      expect(
        diagnostics.filter((entry) => entry.filename === rule + '.tsx'),
        rule
      ).toContainEqual(
        expect.objectContaining({
          code: 'jsx-a11y(' + rule + ')',
          severity: 'error',
        })
      )
    }
    expect(diagnostics.filter((entry) => entry.filename === 'valid.tsx')).toEqual([])
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}, 30_000)

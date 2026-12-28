import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import { generateTypes } from '../src/generate'
import { getOptions, loadThestralUI } from '../src/utils'

vi.mock('../src/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/utils')>()),
  loadThestralUI: vi.fn(),
}))

test('generates property types for the exported declarations in the configured files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-cli-types-'))
  try {
    const tsconfigPath = join(root, 'tsconfig.json')
    const options = await getOptions({ root, tsconfigPath })
    const panel = join(root, 'Panel')
    const row = join(root, 'Row')
    await mkdir(options.paths.dotDir)
    await writeFile(
      tsconfigPath,
      JSON.stringify({ compilerOptions: { strict: true, types: [] } })
    )
    await writeFile(
      panel + '.ts',
      'interface Private { hidden: number }\n' +
        'export interface PanelProps { title: string; compact?: boolean }\n' +
        'export type PanelState = { index: number }'
    )
    await writeFile(row + '.tsx', 'export const Row = { active: false, label: "row" }')
    await writeFile(join(root, 'Other.ts'), 'export interface Other { other: number }')
    vi.mocked(loadThestralUI).mockResolvedValueOnce({
      nameToPaths: {
        PanelProps: new Set([panel]),
        PanelState: new Set([panel]),
        Row: new Set([row]),
      },
    })

    await generateTypes(options)

    expect(loadThestralUI).toHaveBeenCalledWith(options.thestraluiOptions)
    expect(JSON.parse(await readFile(options.paths.types, 'utf8'))).toEqual({
      PanelProps: [
        ['title', 'string'],
        ['compact', 'boolean | undefined'],
      ],
      PanelState: [['index', 'number']],
      Row: [
        ['active', 'boolean'],
        ['label', 'string'],
      ],
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('rejects a missing project before writing any declarations', async () => {
  const root = await mkdtemp(join(tmpdir(), 'thestralui-cli-types-'))
  try {
    const options = await getOptions({ root })
    await mkdir(options.paths.dotDir)
    vi.mocked(loadThestralUI).mockResolvedValueOnce(null)
    await expect(generateTypes(options)).rejects.toThrow('No thestralui config')
    await expect(readFile(options.paths.types)).rejects.toMatchObject({ code: 'ENOENT' })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

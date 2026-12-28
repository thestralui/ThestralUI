import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

export async function withTypeFixture(
  name: string,
  inspect: (
    root: string,
    decl: string,
    run: () => { status: number | null; output: string }
  ) => Promise<void>
) {
  const root = await mkdtemp(join(tmpdir(), 'api-public-contracts-probe-'))
  try {
    const pkg = join(root, 'code/ui/thestralui')
    await mkdir(pkg, { recursive: true })
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({ name: 'fixture', private: true, workspaces: ['code/ui/*'] })
    )
    await writeFile(
      join(pkg, 'package.json'),
      JSON.stringify({
        name: 'thestralui',
        version: '1.0.0',
        types: './index.d.ts',
        files: ['index.d.ts'],
      })
    )
    const scripts = join(root, 'repo/ci/probes')
    await mkdir(scripts, { recursive: true })
    // Run the production audit through the gate CLI on a tiny installed declaration fixture.
    // The workspace gate separately verifies the real npm pack file selection.
    await writeFile(
      join(scripts, name + '.gate.ts'),
      `
      import original, {audit} from ${JSON.stringify(join(import.meta.dir, name + '.gate.ts'))}
      import {readDeclarations} from ${JSON.stringify(join(import.meta.dir, 'api-public-contracts-declarations.ts'))}
      import {mkdirSync,cpSync,existsSync} from 'node:fs'
      import {join} from 'node:path'
      export default {...original,async run(){
        const consumer=join(process.cwd(),'install')
        const packages=[]
        for(const [name,dir] of [['thestralui','code/ui/thestralui'],['@thestralui/core','code/core/core']]){
          if(!existsSync(join(dir,'package.json'))) continue
          const packed=join(consumer,'node_modules',name)
          mkdirSync(packed,{recursive:true})
          cpSync(dir,packed,{recursive:true})
          packages.push({name,dir,packed,version:'1.0.0'})
        }
        return audit(readDeclarations({consumer,packages}))
      }}`
    )
    const run = () => {
      const scan = spawnSync(process.execPath, [join(import.meta.dir, 'run.ts'), name], {
        cwd: root,
        encoding: 'utf8',
      })
      if (scan.error) throw scan.error
      return { status: scan.status, output: scan.stdout + scan.stderr }
    }
    await inspect(root, join(pkg, 'index.d.ts'), run)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

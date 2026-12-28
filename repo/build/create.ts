import { join } from 'node:path'
import { run } from '../../devtools/create-thestralui/src/cli'
import { starterMap } from './starter-map'

await run(starterMap(join(import.meta.dir, '../..')))

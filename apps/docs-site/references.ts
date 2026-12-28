import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { evaluate } from '@mdx-js/mdx'
import { createElement } from 'react'
import * as runtime from 'react/jsx-runtime'
import { renderToStaticMarkup } from 'react-dom/server'
import rehypeSlug from 'rehype-slug-mdx'
import remarkGfm from 'remark-gfm'
import { parse } from 'yaml'

import { referenceWidgets } from './reference-widgets'

const directory = join(import.meta.dir, '../../docs/reference')

export async function readReferences() {
  const pages = []
  for (const section of ['intro', 'guides', 'core', 'components']) {
    const folder = join(directory, section)
    const entries = await readdir(folder, { withFileTypes: true })
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      let filename = join(folder, entry.name)
      const slug = entry.name.replace(/\.mdx$/, '')
      if (section === 'components') {
        if (!entry.isDirectory()) continue
        const versions = (await readdir(filename))
          .filter((name) => name.endsWith('.mdx'))
          .map((name) => name.slice(0, -4))
          .sort((a, b) => Bun.semver.order(b, a))
        if (!versions.length) throw Error(`Missing component reference in ${filename}`)
        filename = join(filename, versions[0] + '.mdx')
      } else if (!entry.isFile() || !entry.name.endsWith('.mdx')) {
        continue
      }
      const source = await readFile(filename, 'utf8')
      const front = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(source)
      if (!front) throw Error(`Missing frontmatter in ${filename}`)
      const { title, description = '' } = parse(front[1])
      if (typeof title !== 'string' || !title.trim() || typeof description !== 'string') {
        throw Error(`Invalid title or description in ${filename}`)
      }

      try {
        const { default: Article } = await evaluate(source.slice(front[0].length), {
          ...runtime,
          remarkPlugins: [remarkGfm],
          rehypePlugins: [rehypeSlug],
        })
        const html = renderToStaticMarkup(
          createElement(Article, { components: referenceWidgets })
        )
        pages.push({
          section,
          path: `/docs/${section}/${slug}/`,
          title,
          description,
          html,
        })
      } catch (cause) {
        throw Error(`Cannot render ${filename}: ${cause}`, { cause })
      }
    }
  }
  return pages
}

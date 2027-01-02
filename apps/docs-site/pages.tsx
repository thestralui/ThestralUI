import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { readCatalog } from './catalog'
import { declarationTable } from './catalog'
import type { readReferences } from './references'

type Example = ReturnType<typeof readCatalog>[number]
type Reference = Awaited<ReturnType<typeof readReferences>>[number]
type Link = { path: string; title: string }
type Group = Link & { links: Link[] }
const repo = 'https://github.com/thestralui/ThestralUI'
const sections = [
  {
    id: 'intro',
    title: 'Getting started',
    description: 'Install ThestralUI, configure a theme, and build your first interface.',
  },
  {
    id: 'guides',
    title: 'Guides',
    description:
      'Set up a framework, compose a design system, and optimize a production build.',
  },
  {
    id: 'core',
    title: 'Core API',
    description:
      'Reference for styling, tokens, animation, configuration, and the compiler.',
  },
  {
    id: 'components',
    title: 'Component reference',
    description: 'Composition patterns and API reference for individual components.',
  },
]
const catalogPath = '/components/'
const label = (id: string) =>
  ({
    'qr-code': 'QRCode',
    'thestralui-provider': 'ThestralUIProvider',
    'react-native-web': 'React Native Web',
    'z-index-stack': 'ZIndexStack',
  })[id] ??
  id
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('')
const catalogLink = (e: Example) => ({
  title: label(e.id),
  path: catalogPath + e.id + '/',
})

function Mark() {
  return (
    <span aria-hidden="true" className="brand-mark">
      <i />
      <i />
      <i />
    </span>
  )
}
function Nav({ groups, path }: { groups: Group[]; path: string }) {
  return (
    <nav className="side-nav" aria-label="Documentation index">
      <label className="filter-label" htmlFor="nav-filter">
        Find a page
      </label>
      <input
        id="nav-filter"
        type="search"
        autoComplete="off"
        placeholder="Filter pages…"
      />
      <p id="filter-status" role="status" hidden>
        No matching pages.
      </p>
      {groups.map((group) => (
        <details
          key={group.path}
          className="nav-group"
          open={path.startsWith(group.path)}
        >
          <summary>{group.title}</summary>
          <ul>
            {group.links.map((link) => (
              <li key={link.path}>
                <a
                  href={link.path}
                  aria-current={link.path === path ? 'page' : undefined}
                >
                  {link.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  )
}
function Header({ path }: { path: string }) {
  const links = [
    { path: '/docs/guides/', title: 'Guides' },
    { path: '/components/', title: 'Components' },
    { path: '/docs/core/', title: 'API' },
  ]
  return (
    <header className="top">
      <div className="top-inner">
        <a className="brand" href="/">
          <Mark />
          ThestralUI
        </a>
        <nav className="top-nav" aria-label="Main">
          {links.map((link) => (
            <a
              key={link.path}
              className={path.startsWith(link.path) ? 'selected' : undefined}
              href={link.path}
            >
              {link.title}
            </a>
          ))}
        </nav>
        <a className="repo" href={repo}>
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </div>
    </header>
  )
}
function Page({
  path,
  title,
  description,
  groups,
  children,
  demo,
}: {
  path: string
  title: string
  description?: string
  groups: Group[]
  children: ReactNode
  demo?: string
}) {
  const home = path === '/'
  return (
    '<!doctype html>' +
    renderToStaticMarkup(
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{`${title} · ThestralUI`}</title>
          {description && <meta name="description" content={description} />}
          <link rel="stylesheet" href="/assets/site.css" />
          <script defer src="/assets/site.js" />
          {demo && <script type="module" src={`/assets/examples/${demo}.js`} />}
        </head>
        <body>
          <a className="skip" href="#main">
            Skip to content
          </a>
          <Header path={path} />
          {home ? (
            <main className="home" id="main">
              {children}
            </main>
          ) : (
            <div className="workspace">
              <aside>
                <details className="mobile-nav" open>
                  <summary>Browse documentation</summary>
                  <Nav path={path} groups={groups} />
                </details>
              </aside>
              <main id="main" className="reading">
                {children}
              </main>
            </div>
          )}
          <footer className="site-footer">
            <a className="brand" href="/">
              <Mark />
              ThestralUI
            </a>
            <span>Documentation</span>
            <a href={repo}>Source on GitHub ↗</a>
          </footer>
        </body>
      </html>
    )
  )
}
function Crumbs({ parent, title }: { parent: Link; title: string }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <a href={parent.path}>{parent.title}</a>
      <span aria-hidden="true"> / </span>
      <span>{title}</span>
    </nav>
  )
}
function Intro({ title, description }: { title: string; description: string }) {
  return (
    <header className="article-head">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  )
}
function Directory({ links }: { links: (Link & { description?: string })[] }) {
  return (
    <ul className="directory">
      {links.map((link) => (
        <li key={link.path}>
          <a href={link.path}>
            <span>{link.title}</span>
            <b aria-hidden="true">↗</b>
            {link.description && <small>{link.description}</small>}
          </a>
        </li>
      ))}
    </ul>
  )
}
function Home({ count }: { count: number }) {
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">
            <span className="rule" /> Developer documentation
          </div>
          <h1>
            ThestralUI
            <br />
            <em>documentation</em>
          </h1>
          <p>
            Build for web and native with typed components, shared design tokens, and an
            optimizing compiler.
          </p>
          <div className="actions">
            <a className="primary" href="/docs/intro/installation/">
              Get started <span aria-hidden="true">→</span>
            </a>
            <a className="quiet" href="/components/">
              Browse components
            </a>
          </div>
        </div>
        <figure
          className="anatomy"
          aria-label="Button anatomy, showing the frame, icon and text slots"
        >
          <figcaption>
            <span>Component anatomy</span>
            <code>Button</code>
          </figcaption>
          <div className="drawing" aria-hidden="true">
            <div className="specimen">
              <span className="sample-button">
                <strong>＋</strong>Add item
              </span>
            </div>
            <span className="callout frame">Button.Frame</span>
            <span className="callout icon">Button.Icon</span>
            <span className="callout txt">Button.Text</span>
          </div>
          <a href="/components/button/">
            Explore Button <span aria-hidden="true">↗</span>
          </a>
        </figure>
      </section>
      <section className="explore">
        <h2>Explore the library</h2>
        <Directory
          links={[
            {
              title: 'Guides',
              path: '/docs/guides/',
              description:
                'Framework setup, custom components, and production workflows.',
            },
            {
              title: 'Component catalog',
              path: '/components/',
              description: `Try ${count} live examples and copy their source.`,
            },
            {
              title: 'API reference',
              path: '/docs/core/',
              description: 'Configuration, styling APIs, types, and hooks.',
            },
          ]}
        />
      </section>
    </>
  )
}
function ExamplePage({
  example,
  reference,
}: {
  example: Example
  reference?: Reference
}) {
  const title = label(example.id)
  return (
    <>
      <Crumbs parent={{ path: catalogPath, title: 'Component catalog' }} title={title} />
      <Intro title={title} description={example.summary} />
      <div className="section-links">
        <a href="#preview">Live example</a>
        <a href="#usage">Usage</a>
        <a href="#variants">Variants</a>
        <a href="#accessibility">Accessibility</a>
        <a href="#props">Props</a>
      </div>
      <section id="preview">
        <h2>Live example</h2>
        <div className="demo-panel">
          <div className="panel-bar">Web preview</div>
          <div id="live-example">
            <noscript>Enable JavaScript to run this example.</noscript>
          </div>
        </div>
      </section>
      <section id="usage">
        <h2>Usage</h2>
        <div className="source">
          <div className="panel-bar">
            <code>{example.id}.tsx</code>
            <button className="copy" type="button" data-copy="example-source">
              Copy code
            </button>
          </div>
          <pre>
            <code id="example-source">{example.usage}</code>
          </pre>
        </div>
        <p className="sr-only" id="copy-status" role="status" />
      </section>
      <section id="variants">
        <h2>Variants</h2>
        <p>{example.variants}</p>
      </section>
      <section id="accessibility">
        <h2>Accessibility</h2>
        <p>{example.accessibility}</p>
      </section>
      {reference && (
        <p className="reference-link">
          <a href={reference.path}>Read the {reference.title} reference →</a>
        </p>
      )}
      <section id="props">
        <h2>Props</h2>
        <p>
          Types from the packed package declarations. A question mark marks an optional
          prop.
        </p>
        <article
          className="prose prop-tables"
          dangerouslySetInnerHTML={{ __html: example.props }}
        />
      </section>
    </>
  )
}

export function renderPages(examples: Example[], references: Reference[]) {
  const pages = new Map<string, string>()
  const groups: Group[] = sections.map(({ id, title }) => ({
    title,
    path: `/docs/${id}/`,
    links: references
      .filter((r) => r.section === id)
      .sort((a, b) => a.title.localeCompare(b.title)),
  }))
  groups.splice(2, 0, {
    title: 'Component catalog',
    path: catalogPath,
    links: examples.map(catalogLink),
  })
  function add(
    path: string,
    title: string,
    description: string,
    children: ReactNode,
    demo?: string
  ) {
    if (pages.has(path)) throw Error('Duplicate route ' + path)
    pages.set(path, Page({ path, title, description, children, demo, groups }))
  }
  add(
    '/',
    'Documentation',
    'ThestralUI guides, live components and API reference.',
    <Home count={examples.length} />
  )
  add(
    '/docs/',
    'Documentation index',
    '',
    <>
      <Intro title="Documentation index" description="" />
      <Directory links={groups} />
    </>
  )
  for (const group of groups) {
    const description =
      sections.find((s) => group.path === `/docs/${s.id}/`)?.description ??
      'Live web examples, copyable usage, accessibility notes, and published prop types.'
    add(
      group.path,
      group.title,
      description,
      <>
        <Crumbs parent={{ path: '/', title: 'Documentation' }} title={group.title} />
        <Intro title={group.title} description={description} />
        <Directory
          links={
            group.path === catalogPath
              ? examples.map((e) => ({ ...catalogLink(e), description: e.summary }))
              : group.links
          }
        />
      </>
    )
  }
  for (const r of references) {
    const parent = groups.find((g) => g.path === `/docs/${r.section}/`)
    if (!parent) throw Error('Unknown reference section ' + r.section)
    add(
      r.path,
      r.title,
      r.description,
      <>
        <Crumbs parent={parent} title={r.title} />
        <Intro title={r.title} description={r.description} />
        <article className="prose" dangerouslySetInnerHTML={{ __html: r.html }} />
      </>
    )
  }
  for (const example of examples) {
    const refId = example.id === 'input' ? 'inputs' : example.id
    const reference = references.find((r) => r.path === `/docs/components/${refId}/`)
    const { path, title } = catalogLink(example)
    add(
      path,
      title,
      example.summary,
      <ExamplePage example={example} reference={reference} />,
      example.id
    )
  }
  for (const base of ['view', 'text']) {
    const title = label(base) + ' props'
    add(
      `/props/base-${base}/`,
      title,
      '',
      <>
        <Crumbs
          parent={{ path: catalogPath, title: 'Component catalog' }}
          title={title}
        />
        <Intro
          title={title}
          description="Shared properties inherited by component families."
        />
        <article
          className="prose"
          dangerouslySetInnerHTML={{ __html: declarationTable('base-' + base) }}
        />
      </>
    )
  }
  return pages
}

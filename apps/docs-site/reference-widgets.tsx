import { marked } from 'marked'
import { Children, isValidElement, type ReactNode } from 'react'
import { propGroups, type PropGroup } from '../../docs/prop-groups'
import { declarationTable } from './catalog'

function inline(value: ReactNode) {
  if (typeof value !== 'string') return value
  return (
    <span
      dangerouslySetInnerHTML={{ __html: marked.parseInline(value, { async: false }) }}
    />
  )
}

type PropRow = {
  name: string
  type: string
  required?: boolean
  default?: string | number | boolean
  platform?: string
  description?: ReactNode
}

function PropsTable({ data, inherits = '' }: { data: PropRow[]; inherits?: string }) {
  const groups = inherits.split(/\s+/).filter(Boolean)
  return (
    <>
      {data.length > 0 && <PropRows data={data} />}
      {groups.length > 0 && (
        <p className="inherited-props">
          Also accepts{' '}
          {groups.map((key, index) => {
            if (!Object.hasOwn(propGroups, key)) throw Error('Unknown prop group ' + key)
            return (
              <span key={key}>
                {index > 0 && ', '}
                <a href={`/docs/core/inherited-props/#${key}`}>
                  {propGroups[key as PropGroup]}
                </a>
              </span>
            )
          })}
        </p>
      )}
    </>
  )
}

function PropRows({ data }: { data: PropRow[] }) {
  return (
    <table className="reference-props">
      <thead>
        <tr>
          <th>Property</th>
          <th>Type</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index}>
            <th scope="row">
              <code>{row.name}</code>
              {row.required && ' (required)'}
            </th>
            <td>
              <code>{row.type}</code>
            </td>
            <td>
              {inline(row.description)}
              {row.default !== undefined && (
                <>
                  {' '}
                  Default <code>{String(row.default)}</code>.
                </>
              )}
              {row.platform && (
                <>
                  {' '}
                  Platform <code>{row.platform}</code>.
                </>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <table>
      <thead>
        <tr>
          {headers.map((cell) => (
            <th key={cell} scope="col">
              {inline(cell)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j}>{inline(cell)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

type ChildProps = { children?: ReactNode; value?: string; defaultValue?: string }
const contents = ({ children }: ChildProps) => <>{children}</>

function Tabs({ children, defaultValue }: ChildProps) {
  const items = Children.toArray(children).filter(isValidElement<ChildProps>)
  const list = items.find((item) => item.type === Tabs.List)
  const labels = new Map(
    Children.toArray(list?.props.children)
      .filter(isValidElement<ChildProps>)
      .map((item) => [item.props.value, item.props.children])
  )
  return (
    <>
      {items
        .filter((item) => item.type === Tabs.Content)
        .map(({ props }) => (
          <details key={props.value} open={props.value === defaultValue}>
            <summary>{labels.get(props.value) ?? props.value}</summary>
            {props.children}
          </details>
        ))}
    </>
  )
}

Tabs.List = function TabList({ children }: ChildProps) {
  return contents({ children })
}
Tabs.Tab = contents
Tabs.Content = contents

export const referenceWidgets = {
  LiveExample: ({ name }: { name: string }) => (
    <div className="demo-panel">
      <div id="live-example">
        <noscript>Enable JavaScript to run this example.</noscript>
      </div>
      <script type="module" src={`/assets/examples/${name}.js`} />
    </div>
  ),
  IntroParagraph: ({ children }: ChildProps) => (
    <div className="intro-paragraph">{children}</div>
  ),
  Notice: ({ children }: ChildProps) => <aside className="notice">{children}</aside>,
  Wide: contents,
  Link: 'a' as const,
  Code: 'code' as const,
  MDXTabs: Tabs,
  InlineTabs: Tabs,
  Highlights: ({ features }: { features: ReactNode[] }) => (
    <ul>
      {features.map((feature, i) => (
        <li key={i}>{inline(feature)}</li>
      ))}
    </ul>
  ),
  InheritedProps: () => (
    <div
      className="prop-index"
      dangerouslySetInnerHTML={{ __html: declarationTable('inherited') }}
    />
  ),
  PropsTable,
  SimpleTable,
}

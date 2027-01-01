const controls = new Set([
  'input',
  'textarea',
  'select',
  'Input',
  'TextArea',
  'Checkbox',
  'Switch',
  'Select.Trigger',
  'SelectTrigger',
  'Select.Group',
  'SelectGroup',
  'RadioGroup.Item',
  'RadioGroupItem',
  'Slider',
  'Slider.Thumb',
  'SliderThumb',
])
const roots = new Set(
  [...controls, 'label', 'Label', 'FormField', 'Field'].map((name) => name.split('.')[0])
)
const labelledByProp = new Map([
  ['Checkbox', 'labelledBy'],
  ['RadioGroup.Item', 'labelledBy'],
  ['RadioGroupItem', 'labelledBy'],
  ['Switch', 'labeledBy'],
])

function attribute(node, name) {
  if (!name) return
  return node.openingElement.attributes.find(
    (item) => item.type === 'JSXAttribute' && item.name.name === name
  )
}

function valueOf(attribute) {
  const value = attribute?.value
  return value?.type === 'JSXExpressionContainer' ? value.expression : value
}

function supplied(value) {
  if (!value || value.type === 'JSXEmptyExpression') return false
  if (value.type === 'Literal')
    return typeof value.value === 'string' && !!value.value.trim()
  if (value.type === 'TemplateLiteral' && !value.expressions.length)
    return !!value.quasis[0].value.cooked?.trim()
  return !(value.type === 'Identifier' && value.name === 'undefined')
}

function labelContent(node) {
  return node.children.some((child) => {
    if (child.type === 'JSXText') return !!child.value.trim()
    if (child.type === 'JSXExpressionContainer') return supplied(child.expression)
    return (
      (child.type === 'JSXElement' || child.type === 'JSXFragment') && labelContent(child)
    )
  })
}

function binding(source, node, name) {
  for (let scope = source.getScope(node); scope; scope = scope.upper) {
    const found = scope.set.get(name)
    if (found) return found
  }
}

function idKey(source, node, attributeName) {
  const value = valueOf(attribute(node, attributeName))
  if (value?.type === 'Literal' && supplied(value)) return value.value
  if (value?.type !== 'Identifier') return
  const id = binding(source, node, value.name)
  const declaration = id?.defs[0]
  const call = declaration?.node.init
  if (declaration?.parent?.kind !== 'const' || call?.type !== 'CallExpression') return
  const callee = call.callee
  if (callee.type === 'Identifier') {
    const hook = binding(source, call, callee.name)?.defs[0]
    if (hook?.parent?.source?.value === 'react' && hook.node.imported?.name === 'useId')
      return id
  }
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.object.type === 'Identifier' &&
    callee.property.name === 'useId'
  ) {
    const react = binding(source, call, callee.object.name)?.defs[0]
    if (
      react?.parent?.source?.value === 'react' &&
      ['ImportDefaultSpecifier', 'ImportNamespaceSpecifier'].includes(react.node.type)
    )
      return id
  }
}

const thestraluiModule =
  /^(?:thestralui(?:\/|$)|@thestralui\/(?:ui|input|label|select|checkbox|switch|radio-group|slider)(?:\/|$))/

function elementName(source, node, importedNames) {
  let name = node.openingElement.name
  const parts = []
  while (name.type === 'JSXMemberExpression') {
    parts.unshift(name.property.name)
    name = name.object
  }
  if (name.type !== 'JSXIdentifier') return
  if (!roots.has(name.name) && !importedNames.has(name.name)) return
  if (/^[a-z]/.test(name.name) && !parts.length) return name.name
  const def = binding(source, node, name.name)?.defs[0]
  if (!def) return [name.name, ...parts].join('.')
  const module = def.parent?.source?.value
  if (!module || !(thestraluiModule.test(module) || module.startsWith('.'))) return
  if (def.node.type === 'ImportNamespaceSpecifier') return parts.join('.')
  if (def.node.type === 'ImportSpecifier')
    return [def.node.imported.name, ...parts].join('.')
  if (def.node.type === 'ImportDefaultSpecifier') return [name.name, ...parts].join('.')
}

function ancestor(node, names, name) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (names.get(parent) === name) return parent
  }
}

function publicEntry(source, node, entry) {
  let root = node.openingElement.name
  while (root.type === 'JSXMemberExpression') root = root.object
  const def = binding(source, node, root.name)?.defs[0]
  if (!['ImportSpecifier', 'ImportNamespaceSpecifier'].includes(def?.node.type))
    return false
  return ['thestralui', 'thestralui/web', 'thestralui/native', entry].includes(
    def.parent.source.value
  )
}

// Only the styled editors register automatically. Require one unambiguous
// editor and a caption in the very same Field or Field.Item association.
function namedFieldEditor(source, node, names) {
  if (!['Input', 'TextArea'].includes(names.get(node))) return false
  const parent = node.parent
  const item = names.get(parent) === 'Field.Item'
  const field = item ? parent.parent : parent
  if (
    names.get(field) !== 'Field' ||
    !publicEntry(source, field, 'thestralui/field') ||
    (item && !publicEntry(source, parent, 'thestralui/field')) ||
    !publicEntry(source, node, 'thestralui/input')
  )
    return false
  let label
  for (const sibling of parent.children) {
    if (sibling === node || sibling.type === 'JSXText') continue
    if (
      sibling.type === 'JSXExpressionContainer' &&
      sibling.expression.type === 'JSXEmptyExpression'
    )
      continue
    const part = names.get(sibling)
    if (
      !['Field.Label', 'Field.Description', 'Field.Error'].includes(part) ||
      !publicEntry(source, sibling, 'thestralui/field')
    )
      return false
    if (part === 'Field.Label') {
      if (label || attribute(sibling, 'htmlFor') || attribute(sibling, 'aria-hidden'))
        return false
      label = sibling
    }
  }
  return !!label && labelContent(label)
}

function webNativeSelect(select) {
  const prop = select && attribute(select, 'native')
  if (!prop) return false
  const value = valueOf(prop)
  return (
    prop.value === null ||
    value?.value === true ||
    value?.value === 'web' ||
    (value?.type === 'ArrayExpression' &&
      value.elements.some((item) => item?.value === 'web'))
  )
}

// Select can name the control from its displayed selection. Only count
// literal choices with matching, nonempty ItemText in this Select.
function namedSelection(node, names) {
  const name = names.get(node)
  const group = name === 'Select.Group' || name === 'SelectGroup'
  if (!group && name !== 'Select.Trigger' && name !== 'SelectTrigger') return false
  const select = ancestor(node, names, 'Select')
  if (!select || attribute(select, 'renderValue')) return false
  if (select.openingElement.attributes.some((prop) => prop.type === 'JSXSpreadAttribute'))
    return false
  if (
    !group &&
    !node.children.some(
      (child) =>
        names.get(child) === 'Select.Value' &&
        !child.children.length &&
        !attribute(child, 'children') &&
        !attribute(child, 'aria-hidden')
    )
  )
    return false

  const choice = valueOf(attribute(select, 'value') ?? attribute(select, 'defaultValue'))
  const choices = choice?.type === 'ArrayExpression' ? choice.elements : [choice]
  const multiple = attribute(select, 'multiple')
  if (multiple && multiple.value !== null && valueOf(multiple)?.value !== true)
    return false
  if (!!multiple !== (choice?.type === 'ArrayExpression') || !choices.length) return false

  function hasOption(parent, value) {
    return parent.children.some((child) => {
      const part = names.get(child)
      if (part === 'Select.Item') {
        const option = valueOf(attribute(child, 'value'))
        return (
          option?.type === 'Literal' &&
          option.value === value &&
          child.children.some(
            (text) =>
              names.get(text) === 'Select.ItemText' &&
              text.children.some((item) => item.type === 'JSXText' && item.value.trim())
          )
        )
      }
      return (
        ['Select.Content', 'Select.Viewport', 'Select.Group'].includes(part) &&
        hasOption(child, value)
      )
    })
  }
  return choices.every(
    (item) =>
      item?.type === 'Literal' &&
      supplied(item) &&
      hasOption(group ? node : select, item.value)
  )
}

function formControlHasLabel(context) {
  const source = context.sourceCode
  const importedNames = new Set()
  const elements = []
  return {
    ImportDeclaration(node) {
      if (thestraluiModule.test(node.source.value) || node.source.value.startsWith('.'))
        for (const item of node.specifiers) {
          if (item.type === 'ImportNamespaceSpecifier' || roots.has(item.imported?.name))
            importedNames.add(item.local.name)
        }
    },
    JSXElement(node) {
      elements.push(node)
    },
    'Program:exit'() {
      const names = new Map(
        elements.map((node) => [node, elementName(source, node, importedNames)])
      )
      if (!elements.some((node) => controls.has(names.get(node)))) return
      const targets = new Map()
      const ids = new Map()
      for (const node of elements) {
        const name = names.get(node)
        if (name === 'Select') continue
        let target = controls.has(name)
        let idSite = node
        const group = name === 'Select.Group' || name === 'SelectGroup'
        if (group || name === 'Select.Trigger' || name === 'SelectTrigger') {
          const select = ancestor(node, names, 'Select')
          const native = webNativeSelect(select)
          if (native && !group) continue // The group renders the HTML select.
          if (group) target = native
          // The native group's DOM id always comes from Select. Trigger can override it.
          if (select && target && (group || !attribute(node, 'id'))) idSite = select
        }
        if (target) targets.set(node, idSite)
        const id = idKey(source, idSite, 'id')
        if (id !== undefined) ids.set(id, (ids.get(id) ?? 0) + 1)
      }
      // The slider's interactive DOM role is on each authored thumb.
      const slidersWithThumbs = new Set()
      for (const node of targets.keys()) {
        if (names.get(node) !== 'Slider.Thumb' && names.get(node) !== 'SliderThumb')
          continue
        slidersWithThumbs.add(ancestor(node, names, 'Slider'))
      }
      for (const [node, idSite] of targets) {
        const name = names.get(node)
        if (slidersWithThumbs.has(node)) continue
        if (
          (name === 'input' || name === 'Input') &&
          String(valueOf(attribute(node, 'type'))?.value).toLowerCase() === 'hidden'
        )
          continue
        const hidden = attribute(node, 'aria-hidden')
        if (
          hidden &&
          (hidden.value === null || String(valueOf(hidden)?.value) === 'true')
        )
          continue
        if (
          node.openingElement.attributes.some(
            (item) => item.type === 'JSXSpreadAttribute'
          )
        )
          continue
        if (
          supplied(valueOf(attribute(node, 'aria-label'))) ||
          supplied(valueOf(attribute(node, 'aria-labelledby'))) ||
          supplied(valueOf(attribute(node, labelledByProp.get(name)))) ||
          namedSelection(node, names) ||
          namedFieldEditor(source, node, names)
        )
          continue
        if (
          names.get(node.parent) === 'FormField' &&
          supplied(valueOf(attribute(node.parent, 'label')))
        )
          continue
        const id = idKey(source, idSite, 'id')
        if (ids.get(id) === 1) {
          const siblings = idSite.parent.children ?? []
          const related =
            idSite === node ? siblings : [...siblings, ...(node.parent.children ?? [])]
          const labels = related.filter(
            (sibling) =>
              ['label', 'Label'].includes(names.get(sibling)) &&
              idKey(source, sibling, 'htmlFor') === id
          )
          if (labels.length === 1 && labelContent(labels[0])) continue
        }
        context.report({
          node: node.openingElement,
          messageId: 'missing',
          data: { name },
        })
      }
    },
  }
}

export default {
  meta: { name: 'local' },
  rules: {
    'form-control-has-label': {
      meta: {
        type: 'problem',
        schema: [],
        messages: {
          missing:
            '{{name}} needs aria-label, aria-labelledby, a matching sibling Label, or a directly enclosing labelled FormField.',
        },
      },
      create: formControlHasLabel,
    },
  },
}

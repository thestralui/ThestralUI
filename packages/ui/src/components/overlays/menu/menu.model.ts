/** IDs identify siblings across updates, including items returned by a deferred loader. */
export type MenuItem =
  | {
      type?: 'action'
      id: string
      title: string
      systemImage?: string
      destructive?: boolean
      disabled?: boolean
      state?: 'off' | 'on' | 'mixed'
      onPress: () => void
    }
  | {
      type: 'section' | 'group' | 'submenu'
      id: string
      title?: string
      systemImage?: string
      items: readonly MenuItem[]
    }
  | {
      type: 'deferred'
      id: string
      load: () => readonly MenuItem[] | Promise<readonly MenuItem[]>
    }

export type MenuWireItem = {
  identifier: string
  type: NonNullable<MenuItem['type']>
  id: string
  title?: string
  systemImage?: string
  destructive?: boolean
  disabled?: boolean
  state?: 'off' | 'on' | 'mixed'
  items?: MenuWireItem[]
}

// Only data crosses the Expo bridge. Keep callbacks on the owner of this menu.
export function createMenuModel(items: readonly MenuItem[], snapshot: string) {
  const requests = new Map<string, string>()
  const actions = new Map<string, () => void>()
  const loaders = new Map<string, Extract<MenuItem, { type: 'deferred' }>['load']>()
  function encode(nodes: readonly MenuItem[], parent: string): MenuWireItem[] {
    return nodes.map((item) => {
      const id = parent + '/' + encodeURIComponent(item.id)
      if (item.type === 'deferred') {
        loaders.set(id, item.load)
        return { type: item.type, id, identifier: item.id }
      }
      if ('items' in item) {
        return {
          identifier: item.id,
          type: item.type,
          id,
          title: item.title,
          systemImage: item.systemImage,
          items: encode(item.items, id),
        }
      }
      if (!item.disabled) actions.set(id, item.onPress)
      return {
        type: 'action',
        id,
        identifier: item.id,
        title: item.title,
        systemImage: item.systemImage,
        disabled: item.disabled,
        destructive: item.destructive,
        state: item.state,
      }
    })
  }
  return {
    snapshot,
    items: encode(items, snapshot),
    select: (id: string) => actions.get(id)?.(),
    cancelLoads: () => requests.clear(),
    async load(id: string, request: string) {
      const loader = loaders.get(id)
      if (!loader) return []
      // An uncached element may be requested again. Replace its old callbacks.
      for (const map of [actions, loaders, requests]) {
        for (const key of map.keys()) if (key.startsWith(id + '/')) map.delete(key)
      }
      // Slots load independently. An earlier presentation can finish after
      // this same model has reopened, even when its item IDs did not change.
      requests.set(id, request)
      try {
        const children = await loader()
        return requests.get(id) === request ? encode(children, id + '/' + request) : []
      } finally {
        if (requests.get(id) === request) requests.delete(id)
      }
    },
  }
}

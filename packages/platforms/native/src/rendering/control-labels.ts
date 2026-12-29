type Association = {
  captions: Map<symbol, string>
  controls: Set<() => void>
}

// A host can contain multiple labels and controls with the same public ID.
export function createControlLabels() {
  const associations = new Map<string, Association>()

  function entry(id: string) {
    let association = associations.get(id)
    if (!association) {
      association = { captions: new Map(), controls: new Set() }
      associations.set(id, association)
    }
    return association
  }

  function notify(id: string, association: Association) {
    if (!association.captions.size && !association.controls.size) associations.delete(id)
    for (const update of association.controls) update()
  }

  return {
    register(id: string, text: string) {
      const association = entry(id)
      const token = Symbol()
      association.captions.set(token, text)
      notify(id, association)
      return () => {
        if (association.captions.delete(token)) notify(id, association)
      }
    },
    subscribe(id: string, update: () => void) {
      const association = entry(id)
      association.controls.add(update)
      notify(id, association)
      return () => {
        association.controls.delete(update)
        notify(id, association)
      }
    },
    read(id: string) {
      const association = associations.get(id)
      // As with focus, never guess which of two controls owns a shared ID.
      if (!association || association.controls.size !== 1) return
      return Array.from(association.captions.values()).join(' ') || undefined
    },
  }
}

// The existing free-function entry serves one default host per bridge.
export const controlLabels = /* @__PURE__ */ createControlLabels()

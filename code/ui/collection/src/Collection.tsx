import { createRefComponent } from '@thestralui/core'
import { useComposedRefs } from '@thestralui/compose-refs'
import { isWeb, useIsomorphicLayoutEffect } from '@thestralui/constants'
import type { ThestralUIElement } from '@thestralui/core'
import { Slot, createStyledContext } from '@thestralui/core'
import React from 'react'

type SlotProps = React.ComponentPropsWithoutRef<typeof Slot>
type CollectionElement = ThestralUIElement
interface CollectionProps extends SlotProps {}

// We have resorted to returning slots directly rather than exposing primitives that can then
// be slotted like `<CollectionItem as={Slot}>…</CollectionItem>`.
// This is because we encountered issues with generic types that cannot be statically analysed
// due to creating them dynamically via createCollection.

function createCollection<ItemElement extends ThestralUIElement, ItemData = {}>(
  name: string
) {
  /* -----------------------------------------------------------------------------------------------
   * CollectionProvider
   * ---------------------------------------------------------------------------------------------*/

  // const PROVIDER_NAME = name + 'CollectionProvider'
  // const [createCollectionContext, createCollectionScope] =
  //   createContextScope(PROVIDER_NAME)

  type ContextValue = {
    collectionRef: React.RefObject<CollectionElement | undefined>
    itemMap: Map<
      React.RefObject<ItemElement | undefined>,
      { ref: React.RefObject<ItemElement | undefined> } & ItemData
    >
  }

  type ScopedCollectionProps<P> = P & { scope?: any }

  const { Provider: CollectionProviderImpl, useStyledContext: useCollectionContext } =
    createStyledContext<ContextValue>(
      {
        collectionRef: { current: undefined },
        itemMap: new Map(),
      },
      'Toast'
    )

  const CollectionProvider: React.FC<
    ScopedCollectionProps<{
      children?: React.ReactNode
    }>
  > = (props) => {
    const { scope, children } = props
    const ref = React.useRef<CollectionElement>(undefined)
    const [itemMap] = React.useState<ContextValue['itemMap']>(() => new Map())
    return (
      <CollectionProviderImpl scope={scope} itemMap={itemMap} collectionRef={ref}>
        {children}
      </CollectionProviderImpl>
    )
  }

  CollectionProvider.displayName = 'CollectionProvider'

  /* -----------------------------------------------------------------------------------------------
   * CollectionSlot
   * ---------------------------------------------------------------------------------------------*/

  const COLLECTION_SLOT_NAME = name + 'CollectionSlot'

  const CollectionSlot = createRefComponent<
    CollectionElement | undefined,
    ScopedCollectionProps<CollectionProps>
  >((props, forwardedRef) => {
    const { scope, children, ...slotProps } = props
    const context = useCollectionContext(scope)
    const composedRefs = useComposedRefs(forwardedRef, context.collectionRef)
    return (
      <Slot {...slotProps} ref={composedRefs}>
        {children}
      </Slot>
    )
  })

  CollectionSlot.displayName = COLLECTION_SLOT_NAME

  /* -----------------------------------------------------------------------------------------------
   * CollectionItem
   * ---------------------------------------------------------------------------------------------*/

  const ITEM_SLOT_NAME = name + 'CollectionItemSlot'
  const ITEM_DATA_ATTR = 'data-collection-item'

  type CollectionItemSlotProps = ItemData & {
    children: React.ReactNode
  }

  const CollectionItemSlot = createRefComponent<
    ItemElement | undefined,
    ScopedCollectionProps<CollectionItemSlotProps>
  >((props, forwardedRef) => {
    const { scope, children, ...itemData } = props
    const ref = React.useRef<ItemElement>(undefined)
    const composedRefs = useComposedRefs(forwardedRef, ref)
    const context = useCollectionContext(scope)

    useIsomorphicLayoutEffect(() => {
      context.itemMap.set(ref, { ref, ...(itemData as unknown as ItemData) })
      return () => void context.itemMap.delete(ref)
    })

    return (
      <Slot {...{ [ITEM_DATA_ATTR]: '' }} ref={composedRefs}>
        {children}
      </Slot>
    )
  })

  CollectionItemSlot.displayName = ITEM_SLOT_NAME

  /* -----------------------------------------------------------------------------------------------
   * useCollection
   * ---------------------------------------------------------------------------------------------*/

  function useCollection(scope: string) {
    const context = useCollectionContext(scope)

    const getItems = React.useCallback(() => {
      if (!isWeb) {
        // Native hosts have no querySelectorAll. Item layout effects register
        // siblings in commit order, including each submenu's own collection.
        return Array.from(context.itemMap.values())
      }

      const collectionNode = context.collectionRef.current as HTMLElement
      if (!collectionNode) return []
      // Some hosts forward a ref but consume data attributes. Order the
      // mounted hosts themselves, without searching a marker list per comparison.
      return Array.from(context.itemMap.values())
        .filter((item) => {
          const node = item.ref.current as HTMLElement | undefined
          return node && collectionNode.contains(node)
        })
        .sort((left, right) => {
          const a = left.ref.current as HTMLElement
          const b = right.ref.current as HTMLElement
          if (a === b) return 0
          return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
        })
    }, [context.collectionRef, context.itemMap])

    return getItems
  }

  return [
    { Provider: CollectionProvider, Slot: CollectionSlot, ItemSlot: CollectionItemSlot },
    useCollection,
  ] as const
}

export { createCollection }
export type { CollectionProps }

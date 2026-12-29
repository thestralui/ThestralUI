import { createRefComponent } from '../../runtime/refs/compose-refs'
import { useComposedRefs } from '../../runtime/refs'
import { isWeb, useIsomorphicLayoutEffect } from '../../runtime/environment'
import type { ThestralUIElement } from '../../styling/types/types'
import { Slot } from '../../styling/Slot'
import { createStyledContext } from '../../styling/createStyledContext'
import { orderItems } from '../../runtime/overlay/order'
import React from 'react'

type SlotProps = React.ComponentPropsWithoutRef<typeof Slot>
type CollectionElement = ThestralUIElement
interface CollectionProps extends SlotProps {}

// Returning slots directly preserves the item type from each collection.
function createCollection<ItemElement extends ThestralUIElement, ItemData = {}>(
  name: string
) {
  /* -----------------------------------------------------------------------------------------------
   * CollectionProvider
   * ---------------------------------------------------------------------------------------------*/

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

      return orderItems(
        context.collectionRef.current,
        Array.from(context.itemMap.values())
      )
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

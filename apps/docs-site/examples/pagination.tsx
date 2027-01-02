import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { Pagination } from 'thestralui/pagination'

export const summary = 'Browse a collection one page at a time.'
export const variants =
  'Use visiblePages to change the size of the numbered window. Narrow layouts show a count between arrows.'
export const accessibility =
  'The navigation landmark names the collection and the current page gives its position in the result set.'

export default function Example() {
  const [page, setPage] = useState(3)
  return (
    <YStack gap={12}>
      <Text>
        Showing orders {page * 10 + 1}–{page * 10 + 10} of 420
      </Text>
      <Pagination label="Orders" pageCount={42} page={page} onPageChange={setPage} />
    </YStack>
  )
}

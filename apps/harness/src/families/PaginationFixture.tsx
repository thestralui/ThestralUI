import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { Pagination } from 'thestralui/pagination'

export function PaginationFixture() {
  const [page, setPage] = useState(1)
  const [requested, setRequested] = useState(-1)
  return (
    <YStack gap={12}>
      <Text testID="page-accepted">{'Orders ' + (page + 1)}</Text>
      <Pagination
        testID="pages"
        native={false}
        label="Orders"
        page={page}
        pageCount={42}
        onPageChange={setPage}
      />
      <Text testID="page-requested">{'Requested ' + (requested + 1)}</Text>
      <Pagination
        testID="links"
        native
        label="Results"
        page={1}
        pageCount={8}
        onPageChange={setRequested}
        getHref={(p) => '#result-' + p}
      />
    </YStack>
  )
}

import { YStack } from 'thestralui'
import { Pagination } from 'thestralui/pagination'
import { PaginationFixture } from '../families/PaginationFixture'

export function PaginationCase() {
  return (
    <YStack width="100%" padding={16} gap={20}>
      <PaginationFixture />
      <Pagination
        testID="pages-rtl"
        label="الصفحات"
        locale="ar-EG-u-nu-arab"
        direction="rtl"
        pageCount={12}
        defaultPage={6}
      />
    </YStack>
  )
}

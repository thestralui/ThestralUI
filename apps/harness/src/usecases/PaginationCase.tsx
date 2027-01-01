import { Pagination } from 'thestralui/pagination'
import { PaginationFixture } from '../families/PaginationFixture'
import { DemoFrame } from '../families/DemoFrame'

export function PaginationCase() {
  return (
    <DemoFrame gap={20} maxWidth="100%">
      <PaginationFixture />
      <Pagination
        testID="pages-rtl"
        label="الصفحات"
        locale="ar-EG-u-nu-arab"
        direction="rtl"
        pageCount={12}
        defaultPage={6}
      />
    </DemoFrame>
  )
}

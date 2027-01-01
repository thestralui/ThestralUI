import { Pagination } from 'thestralui/pagination'
import { MessageProvider } from 'thestralui/styling'
import { PaginationFixture } from '../families/PaginationFixture'
import { DemoFrame } from '../families/DemoFrame'

export function PaginationCase() {
  return (
    <DemoFrame gap={20} maxWidth="100%">
      <PaginationFixture />
      <MessageProvider
        messages={{
          'page.current': 'الصفحة {page} من {total}',
          'page.go': 'اذهب إلى الصفحة {page}',
          'page.previous': 'الصفحة السابقة',
          'page.next': 'الصفحة التالية',
        }}
      >
        <Pagination
          testID="pages-rtl"
          label="الصفحات"
          locale="ar-EG-u-nu-arab"
          direction="rtl"
          pageCount={12}
          defaultPage={6}
        />
      </MessageProvider>
    </DemoFrame>
  )
}

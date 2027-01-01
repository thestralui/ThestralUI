import { useEffect, useState } from 'react'
import { Button, Text, XStack, YStack } from 'thestralui'
import { DataTable, type Column, type Sort } from 'thestralui/data-table'
import { DemoFrame } from '../families/DemoFrame'

const invoices = [
  { id: 'A-12', customer: 'North Pier', amount: 90 },
  { id: 'A-02', customer: 'Elm Studio', amount: 18 },
  { id: 'A-15', customer: 'Juniper Design and Illustration', amount: 18 },
  { id: 'A-26', customer: 'Willow', amount: 45 },
]
type Invoice = (typeof invoices)[number]
const columns: Column<Invoice>[] = [
  { id: 'id', header: 'Invoice', text: (row) => row.id, pin: 'start', width: 96 },
  {
    id: 'customer',
    header: 'Customer',
    text: (row) => row.customer,
    sortable: true,
    width: 220,
  },
  {
    id: 'amount',
    header: 'Amount',
    text: (row) => '$' + row.amount,
    compare: (a, b) => a.amount - b.amount,
    align: 'end',
    pin: 'end',
    width: 96,
  },
]

function remotePage(page: number) {
  return [1, 2].map((index) => ({
    id: 'R-' + (page * 2 + index),
    customer: index === 1 ? 'Willow' : 'Elm Studio',
    amount: 30 * index,
  }))
}

export function DataTableCase() {
  const [native, setNative] = useState(false)
  const [rtl, setRTL] = useState(false)
  const [compact, setCompact] = useState(false)
  const [remote, setRemote] = useState(false)
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState<Sort | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [rows, setRows] = useState(() => remotePage(0))

  useEffect(() => {
    if (!remote) return
    // The page and sort proposals share one request. Ignore late replies.
    let current = true
    const timer = setTimeout(
      () => {
        if (!current) return
        const data = remotePage(page)
        if (sort) {
          data.sort(
            sort.column === 'amount'
              ? (a, b) => a.amount - b.amount
              : (a, b) => a.customer.localeCompare(b.customer)
          )
          if (sort.direction === 'descending') data.reverse()
        }
        setRows(data)
      },
      page === 1 ? 350 : 10
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [remote, page, sort])

  return (
    <DemoFrame scrollTestID="table-scroll" maxWidth={640} gap={12}>
      <XStack flexWrap="wrap" gap={8}>
        <Button testID="table-look" onPress={() => setNative(!native)}>
          {native ? 'Shared look' : 'System look'}
        </Button>
        <Button testID="table-width" onPress={() => setCompact(!compact)}>
          {compact ? 'Full width' : 'Narrow'}
        </Button>
        <Button testID="table-direction" onPress={() => setRTL(!rtl)}>
          {rtl ? 'Left to right' : 'Right to left'}
        </Button>
        <Button
          testID="table-source"
          onPress={() => {
            setPage(0)
            setSort(null)
            setSelected([])
            setRemote(!remote)
          }}
        >
          {remote ? 'Local data' : 'Remote data'}
        </Button>
      </XStack>
      <Text testID="invoice-selection">
        {'Selected ' + (selected.join(', ') || 'none')}
      </Text>
      <YStack width={compact ? 260 : '100%'} maxWidth="100%">
        <DataTable
          {...(remote
            ? { manual: true as const, rowCount: 1000000 }
            : { manual: false as const })}
          label="Invoices"
          testID="invoices"
          native={native}
          direction={rtl ? 'rtl' : 'ltr'}
          locale="en-US"
          rows={remote ? rows : invoices}
          columns={columns}
          getRowId={(row) => row.id}
          getRowLabel={(row) => row.id}
          isRowDisabled={(row) => row.id === 'A-26'}
          selection="multiple"
          pageSize={2}
          page={page}
          onPageChange={setPage}
          sort={sort}
          onSortChange={setSort}
          value={selected}
          onValueChange={setSelected}
        />
      </YStack>
    </DemoFrame>
  )
}

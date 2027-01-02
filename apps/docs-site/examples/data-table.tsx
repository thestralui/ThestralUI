import { useState } from 'react'
import { Text, YStack } from 'thestralui'
import { DataTable } from 'thestralui/data-table'

export const summary = 'Sort invoices by amount and choose which ones to export.'
export const variants =
  'Pin a column to keep it visible while scrolling. Set pageSize to limit the number of visible invoices.'
export const accessibility =
  'Each row has a readable selection label. Scroll sideways in a narrow browser to see more columns. Small native layouts repeat the column names for each invoice.'

const invoices = [
  { id: 'A-18', client: 'Juniper', amount: 90 },
  { id: 'A-19', client: 'Elm Studio', amount: 120 },
  { id: 'A-20', client: 'North Pier', amount: 45 },
  { id: 'A-21', client: 'Willow', amount: 60 },
]

export default function Example() {
  const [selected, setSelected] = useState<string[]>([])
  return (
    <YStack gap={12} w="100%" maxW={420}>
      <DataTable
        label="Invoices"
        rows={invoices}
        getRowId={(bill) => bill.id}
        getRowLabel={(bill) => bill.id + ' for ' + bill.client}
        columns={[
          {
            id: 'id',
            header: 'Invoice',
            text: (bill) => bill.id,
            pin: 'start',
            width: 100,
          },
          { id: 'client', header: 'Client', text: (bill) => bill.client, sortable: true },
          {
            id: 'amount',
            header: 'Amount',
            text: (bill) => '$' + bill.amount,
            compare: (a, b) => a.amount - b.amount,
            align: 'end',
            width: 112,
          },
        ]}
        selection="multiple"
        value={selected}
        onValueChange={setSelected}
        pageSize={3}
      />
      <Text>Selected for export: {selected.length}</Text>
    </YStack>
  )
}

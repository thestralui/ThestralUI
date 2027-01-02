import { DataTable } from 'thestralui/data-table'

export function DataTableFixture() {
  return (
    <DataTable
      label="Accounts"
      rows={[
        { name: 'Aster', balance: 32 },
        { name: 'Harbor', balance: 10 },
        { name: 'Willow', balance: 60 },
      ]}
      columns={[
        { id: 'account', header: 'Account', text: (row) => row.name, sortable: true },
        {
          id: 'balance',
          header: 'Balance',
          text: (row) => '$' + row.balance,
          compare: (a, b) => a.balance - b.balance,
          align: 'end',
        },
      ]}
      getRowId={(row) => row.name}
      getRowLabel={(row) => row.name}
      selection="single"
      pageSize={2}
    />
  )
}

import { FieldNotes } from '@starter/design'
import { connection } from 'next/server'

export default async function Page() {
  await connection()
  return <FieldNotes />
}

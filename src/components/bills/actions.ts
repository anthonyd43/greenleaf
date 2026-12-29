'use server'

import { redirect } from 'next/navigation'
import { deleteBill } from '@/lib/actions/bills'

/** Delete from the bill's own page, which would otherwise be left showing a bill that is gone. */
export async function deleteBillAndLeave(formData: FormData) {
  await deleteBill(formData)
  redirect('/bills')
}

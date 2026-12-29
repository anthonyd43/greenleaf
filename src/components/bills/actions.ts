'use server'

import { redirect } from 'next/navigation'
import { deleteBill } from '@/lib/actions/bills'

export async function deleteBillAndLeave(formData: FormData) {
  await deleteBill(formData)
  redirect('/bills')
}

import { apiFetch, isMockMode } from "./client"

export const CONTACT_SUBJECTS = [
  "Order Support",
  "Custom PC Build Quote",
  "Warranty & Returns",
  "Wholesale / Business",
  "Other",
] as const

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]

export interface ContactPayload {
  fullName: string
  email: string
  phone?: string
  subject: ContactSubject
  message: string
}

export interface ContactResponse {
  ticketId: string
  message: string
}

/**
 * Submits the contact form to the public `/contact` endpoint.
 * Mock mode resolves with a demo ticket so the UI can be exercised without a
 * backend while still returning the same response shape.
 */
export async function submitContact(
  payload: ContactPayload
): Promise<ContactResponse> {
  if (isMockMode()) {
    return {
      ticketId: `msg_${Math.random().toString(36).slice(2, 11)}`,
      message: "Thanks! Our team will reply within 24 hours.",
    }
  }

  const response = await apiFetch<unknown>("/contact", {
    method: "POST",
    body: JSON.stringify({
      name: payload.fullName,
      email: payload.email,
      phone: payload.phone,
      subject: payload.subject,
      message: payload.message,
    }),
  })

  const data = response.data
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>
    const ticketId =
      typeof record.ticketId === "string"
        ? record.ticketId
        : typeof record.ticket_id === "string"
          ? record.ticket_id
          : `contact_${Date.now().toString(36)}`
    const message =
      typeof record.message === "string" && record.message.trim()
        ? record.message
        : "Thanks! Our team will reply within 24 hours."
    return { ticketId, message }
  }

  return {
    ticketId: `contact_${Date.now().toString(36)}`,
    message: "Thanks! Our team will reply within 24 hours.",
  }
}

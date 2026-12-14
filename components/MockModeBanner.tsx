"use client"

export default function MockModeBanner() {
  const isDev = process.env.NODE_ENV !== "production"
  const mock =
    isDev &&
    process.env.NEXT_PUBLIC_DATA_MODE?.trim().toLowerCase() === "mock"

  if (!isDev || !mock) return null

  return (
    <div
      role="status"
      className="border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-xs font-semibold tracking-wide text-amber-900"
    >
      DEV MOCK DATA MODE — Live backend API is bypassed
    </div>
  )
}

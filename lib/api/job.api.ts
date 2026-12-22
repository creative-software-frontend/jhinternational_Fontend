import { apiFetch, isMockMode } from "./client"

export interface JobPost {
  id: string | number
  slug?: string
  title: string
  department?: string
  location?: string
  type?: string
  experience?: string
  description?: string
  deadline?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function normalizedString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  return trimmed || undefined
}

function firstString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | undefined {
  for (const key of keys) {
    const value = normalizedString(record[key])
    if (value) return value
  }
  return undefined
}

/**
 * Defensively maps an unconfirmed live `/jobs` payload to the UI job shape.
 * Items without a non-empty title are skipped; optional fields are normalized.
 */
export function adaptLiveJobList(raw: unknown): JobPost[] {
  const items = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.data)
      ? raw.data
      : []

  const jobs: JobPost[] = []
  items.forEach((item, index) => {
    if (!isRecord(item)) return

    const title = normalizedString(item.title)
    if (!title) return

    const slug = normalizedString(item.slug)
    const rawId = item.id
    let id: string | number
    if (typeof rawId === "string" && rawId.trim()) {
      id = rawId.trim()
    } else if (typeof rawId === "number" && Number.isFinite(rawId)) {
      id = rawId
    } else {
      id = slug ?? String(index)
    }

    const job: JobPost = { id, title }
    const department = normalizedString(item.department)
    const location = normalizedString(item.location)
    const type = firstString(item, ["type", "employment_type"])
    const experience = normalizedString(item.experience)
    const description = firstString(item, ["description", "short_description"])
    const deadline = firstString(item, ["deadline", "application_deadline"])

    if (slug) job.slug = slug
    if (department) job.department = department
    if (location) job.location = location
    if (type) job.type = type
    if (experience) job.experience = experience
    if (description) job.description = description
    if (deadline) job.deadline = deadline

    jobs.push(job)
  })

  return jobs
}

/**
 * Live job listings only. No fake mock jobs: mock mode returns an empty list,
 * and live fetch errors are propagated so callers can show a real error state.
 */
export async function getJobs(): Promise<JobPost[]> {
  if (isMockMode()) return []

  const response = await apiFetch<unknown>("/jobs", { cache: "no-store" })
  return adaptLiveJobList(response.data)
}

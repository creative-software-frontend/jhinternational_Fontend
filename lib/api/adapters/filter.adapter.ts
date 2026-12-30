import type {
  CheckboxFilterGroup,
  FilterGroup,
  FilterOption,
  RangeFilterGroup,
} from "@/lib/types/filter"

interface LiveFilterPriceBracket {
  label?: string
  min?: number | null
  max?: number | null
}

interface LiveFilterBrand {
  name?: string
  count?: number
}

interface LiveFilterSpec {
  slug?: string
  name?: string
  type?: string
  unit?: string | null
  options?: Array<
    | string
    | number
    | { label?: string; value?: string | number; count?: number }
  >
}

export interface LiveFiltersDto {
  price?: {
    min?: number
    max?: number
    brackets?: LiveFilterPriceBracket[]
  }
  availability?: string[]
  brands?: LiveFilterBrand[]
  specs?: LiveFilterSpec[]
  spec_filters?: LiveFilterSpec[]
  spec_enabled?: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function toLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function availabilityValue(label: string): string {
  const t = label.trim().toLowerCase()
  if (t === "in stock") return "inStock"
  if (t === "out of stock") return "outOfStock"
  if (t === "pre-order" || t === "pre order") return "preOrder"
  if (t === "upcoming") return "upComing"
  return label
}

function formatOptionLabel(
  rawValue: string,
  rawLabel: string,
  unit: string | undefined
): string {
  const label = rawLabel.trim()
  if (!unit) return label || rawValue
  const trimmedUnit = unit.trim()
  if (!trimmedUnit) return label || rawValue
  const base = label || rawValue
  if (base.toLowerCase().endsWith(trimmedUnit.toLowerCase())) return base
  return `${base} ${trimmedUnit}`.trim()
}

function adaptSpecFilterList(specs: unknown): CheckboxFilterGroup[] {
  if (!Array.isArray(specs)) return []
  const groups: CheckboxFilterGroup[] = []

  for (const spec of specs) {
    if (!isRecord(spec)) continue
    const slug =
      typeof spec.slug === "string" && spec.slug.trim() ? spec.slug.trim() : ""
    const name =
      typeof spec.name === "string" && spec.name.trim()
        ? spec.name.trim()
        : toLabel(slug)
    if (!slug || !name) continue

    const unit =
      typeof spec.unit === "string" && spec.unit.trim().length > 0
        ? spec.unit.trim()
        : undefined

    const rawOptions = Array.isArray(spec.options) ? spec.options : []
    const options = rawOptions
      .map((opt): FilterOption | null => {
        if (typeof opt === "string" || typeof opt === "number") {
          const v = String(opt).trim()
          if (!v) return null
          return {
            value: v,
            label: formatOptionLabel(v, v, unit),
            count: undefined,
          }
        }
        if (isRecord(opt)) {
          const rawValue =
            opt.value !== undefined && opt.value !== null
              ? String(opt.value).trim()
              : ""
          const rawLabel =
            opt.label !== undefined && opt.label !== null
              ? String(opt.label).trim()
              : ""
          const value = rawValue || rawLabel
          if (!value) return null
          return {
            value,
            label: formatOptionLabel(value, rawLabel || value, unit),
            count: typeof opt.count === "number" ? opt.count : undefined,
          }
        }
        return null
      })
      .filter((o): o is FilterOption => o !== null && o.value !== "")

    if (options.length > 0) {
      const group: CheckboxFilterGroup = {
        key: slug,
        label: name,
        type: "checkbox",
        defaultOpen: false,
        searchable: options.length > 8,
        options,
      }
      groups.push(group)
    }
  }

  return groups
}

export function adaptLiveFilters(raw: unknown): FilterGroup[] {
  if (!isRecord(raw)) return []
  const dto = raw as LiveFiltersDto
  const groups: FilterGroup[] = []

  const price = dto.price
  const min = typeof price?.min === "number" ? price.min : 0
  const max = typeof price?.max === "number" ? price.max : 0
  if (max > min) {
    const priceGroup: RangeFilterGroup = {
      key: "price",
      label: "Price Range",
      type: "range",
      min: Math.floor(min),
      max: Math.ceil(max),
      step: Math.max(100, Math.round((max - min) / 20 / 100) * 100),
      defaultOpen: true,
    }
    groups.push(priceGroup)
  }

  if (Array.isArray(dto.availability) && dto.availability.length > 0) {
    const options = dto.availability
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((label) => ({
        value: availabilityValue(label),
        label,
        count: undefined,
      }))
    if (options.length > 0) {
      const group: CheckboxFilterGroup = {
        key: "availability",
        label: "Availability",
        type: "checkbox",
        defaultOpen: true,
        options,
      }
      groups.push(group)
    }
  }

  if (Array.isArray(dto.brands) && dto.brands.length > 0) {
    const options = dto.brands
      .filter(
        (b): b is LiveFilterBrand => isRecord(b) && typeof b.name === "string"
      )
      .map((b) => {
        const name = String(b.name)
        return {
          value: name,
          label: name,
          count: typeof b.count === "number" ? b.count : undefined,
        }
      })
    if (options.length > 0) {
      const group: CheckboxFilterGroup = {
        key: "brand",
        label: "Brand",
        type: "checkbox",
        defaultOpen: true,
        searchable: options.length > 6,
        options,
      }
      groups.push(group)
    }
  }

  groups.push(...adaptSpecFilterList(dto.specs))

  return groups
}

export function adaptCategorySpecFilters(raw: unknown): CheckboxFilterGroup[] {
  if (!isRecord(raw)) return []
  const dto = raw as LiveFiltersDto & { data?: unknown }

  // Support both envelope { data: { spec_enabled, spec_filters } } and raw data shape.
  const source = isRecord(dto.data) ? (dto.data as LiveFiltersDto) : dto

  if (source.spec_enabled === false) return []
  if (!Array.isArray(source.spec_filters) || source.spec_filters.length === 0) {
    return []
  }

  return adaptSpecFilterList(source.spec_filters)
}

export function mergeFilterGroups(
  base: FilterGroup[],
  specGroups: CheckboxFilterGroup[]
): FilterGroup[] {
  if (specGroups.length === 0) return base

  const baseKeys = new Set(base.map((g) => g.key))
  const specKeys = new Set(specGroups.map((g) => g.key))

  // Keep price/availability/brand (and any non-spec base groups) from base,
  // but drop any base spec-like group that is being replaced by specGroups.
  const keptBase = base.filter((g) => {
    if (g.key === "price" || g.key === "availability" || g.key === "brand") {
      return true
    }
    // Replace base spec groups when category spec groups provide same key.
    return !specKeys.has(g.key)
  })

  const merged: FilterGroup[] = [...keptBase]

  for (const specGroup of specGroups) {
    // Avoid duplicate keys if base already had it and we kept it (shouldn't happen given logic above)
    if (merged.some((g) => g.key === specGroup.key)) {
      const idx = merged.findIndex((g) => g.key === specGroup.key)
      if (idx >= 0) merged[idx] = specGroup
      continue
    }
    // Only append if not already present
    if (!baseKeys.has(specGroup.key) || !merged.some((g) => g.key === specGroup.key)) {
      merged.push(specGroup)
    }
  }

  // De-dupe defensively by key, keeping first occurrence (price/availability/brand precedence from base).
  const seen = new Set<string>()
  const deduped: FilterGroup[] = []
  for (const group of merged) {
    if (seen.has(group.key)) continue
    seen.add(group.key)
    deduped.push(group)
  }

  // Ensure spec groups that were meant to replace are present (they were appended above; replacement case handled)
  // If a spec key existed in base and we filtered it out, we must add it back.
  for (const specGroup of specGroups) {
    if (!seen.has(specGroup.key)) {
      deduped.push(specGroup)
      seen.add(specGroup.key)
    }
  }

  return deduped
}

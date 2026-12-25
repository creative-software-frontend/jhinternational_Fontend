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

  if (Array.isArray(dto.specs)) {
    for (const spec of dto.specs) {
      if (!isRecord(spec)) continue
      const slug =
        typeof spec.slug === "string" && spec.slug.trim() ? spec.slug : ""
      const name =
        typeof spec.name === "string" && spec.name.trim()
          ? spec.name
          : toLabel(slug)
      if (!slug || !name) continue
      const rawOptions = Array.isArray(spec.options) ? spec.options : []
      const options = rawOptions
        .map((opt): FilterOption | null => {
          if (typeof opt === "string" || typeof opt === "number") {
            const v = String(opt)
            return { value: v, label: v, count: undefined }
          }
          if (isRecord(opt)) {
            const value =
              opt.value !== undefined
                ? String(opt.value)
                : String(opt.label ?? "")
            const label = opt.label !== undefined ? String(opt.label) : value
            if (!value) return null
            return {
              value,
              label,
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
  }

  return groups
}

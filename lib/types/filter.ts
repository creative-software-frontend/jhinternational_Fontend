export type FilterOption = {
  value: string
  label: string
  count?: number
}

export type RangeFilterGroup = {
  key: "price"
  label: string
  type: "range"
  min: number
  max: number
  step?: number
  defaultOpen?: boolean
}

export type CheckboxFilterGroup = {
  key: string
  label: string
  type: "checkbox"
  defaultOpen?: boolean
  searchable?: boolean
  options: FilterOption[]
}

export type FilterGroup = RangeFilterGroup | CheckboxFilterGroup

export type ActiveFilters = {
  minPrice?: number
  maxPrice?: number
  values: Record<string, string[]>
}

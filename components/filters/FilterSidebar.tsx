"use client"

import { useCallback, useEffect, useState } from "react"
import { HiChevronDown, HiOutlineSearch, HiX } from "react-icons/hi"
import type {
  ActiveFilters,
  CheckboxFilterGroup,
  FilterGroup,
  RangeFilterGroup,
} from "@/lib/types/filter"
import { Slider } from "../ui/slider"

type FilterSidebarProps = {
  groups: FilterGroup[]
  active: ActiveFilters
  onToggleOption: (groupKey: string, value: string) => void
  onPriceChange: (min?: number, max?: number) => void
  onReset: () => void
}

const VISIBLE_LIMIT = 6

export default function FilterSidebar({
  groups,
  active,
  onToggleOption,
  onPriceChange,
  onReset,
}: FilterSidebarProps) {
  const hasActiveFilters =
    active.minPrice !== undefined ||
    active.maxPrice !== undefined ||
    Object.values(active.values).some((arr) => arr.length > 0)

  return (
    <aside className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-sm font-bold text-foreground">Filters</span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600"
          >
            <HiX className="size-3.5" />
            Reset
          </button>
        )}
      </div>

      {groups.map((group) =>
        group.type === "range" ? (
          <PriceSection
            key={`${group.key}-${group.min}-${group.max}-${active.minPrice ?? ""}-${active.maxPrice ?? ""}`}
            group={group}
            minPrice={active.minPrice}
            maxPrice={active.maxPrice}
            onApply={onPriceChange}
          />
        ) : (
          <CheckboxSection
            key={group.key}
            group={group}
            selected={active.values[group.key] ?? []}
            onToggle={(value) => onToggleOption(group.key, value)}
          />
        )
      )}
    </aside>
  )
}

function PriceSection({
  group,
  minPrice,
  maxPrice,
  onApply,
}: {
  group: RangeFilterGroup
  minPrice?: number
  maxPrice?: number
  onApply: (min?: number, max?: number) => void
}) {
  const rangeMin = group.min
  const rangeMax = group.max
  const step = group.step ?? 500

  const [currentMin, setCurrentMin] = useState<number>(() =>
    minPrice !== undefined
      ? Math.min(Math.max(minPrice, rangeMin), rangeMax)
      : rangeMin
  )
  const [currentMax, setCurrentMax] = useState<number>(() => {
    const clampedMin =
      minPrice !== undefined
        ? Math.min(Math.max(minPrice, rangeMin), rangeMax)
        : rangeMin
    return maxPrice !== undefined
      ? Math.max(Math.min(maxPrice, rangeMax), clampedMin)
      : rangeMax
  })
  const [minInput, setMinInput] = useState<string>(
    minPrice !== undefined ? String(minPrice) : ""
  )
  const [maxInput, setMaxInput] = useState<string>(
    maxPrice !== undefined ? String(maxPrice) : ""
  )
  const [inputDirty, setInputDirty] = useState(false)

  const emitRange = useCallback(
    (nextMinVal: number, nextMaxVal: number) => {
      const normalizedMin = nextMinVal <= rangeMin ? undefined : nextMinVal
      const normalizedMax = nextMaxVal >= rangeMax ? undefined : nextMaxVal

      if (normalizedMin !== minPrice || normalizedMax !== maxPrice) {
        onApply(normalizedMin, normalizedMax)
      }
    },
    [rangeMin, rangeMax, minPrice, maxPrice, onApply]
  )

  const handleSliderChange = (vals: number[]) => {
    if (!Array.isArray(vals) || vals.length < 2) return
    const nextMin = Math.min(vals[0], vals[1])
    const nextMax = Math.max(vals[0], vals[1])

    setCurrentMin(nextMin)
    setCurrentMax(nextMax)
    setMinInput(nextMin <= rangeMin ? "" : String(nextMin))
    setMaxInput(nextMax >= rangeMax ? "" : String(nextMax))
    setInputDirty(false)
  }

  const handleSliderCommit = (vals: number[]) => {
    if (!Array.isArray(vals) || vals.length < 2) return
    emitRange(Math.min(vals[0], vals[1]), Math.max(vals[0], vals[1]))
  }

  const commitInputs = useCallback(() => {
    const parsedMin = minInput.trim() === "" ? undefined : Number(minInput)
    const parsedMax = maxInput.trim() === "" ? undefined : Number(maxInput)

    let nextMin =
      parsedMin !== undefined && Number.isFinite(parsedMin)
        ? Math.min(Math.max(parsedMin, rangeMin), rangeMax)
        : rangeMin
    let nextMax =
      parsedMax !== undefined && Number.isFinite(parsedMax)
        ? Math.max(Math.min(parsedMax, rangeMax), rangeMin)
        : rangeMax

    if (nextMin > nextMax) {
      ;[nextMin, nextMax] = [nextMax, nextMin]
    }

    setCurrentMin(nextMin)
    setCurrentMax(nextMax)
    setInputDirty(false)
    emitRange(nextMin, nextMax)
  }, [minInput, maxInput, rangeMin, rangeMax, emitRange])

  useEffect(() => {
    if (!inputDirty) return
    const timer = setTimeout(commitInputs, 400)
    return () => clearTimeout(timer)
  }, [inputDirty, commitInputs])

  return (
    <div className="border-t border-border pt-3 first:border-t-0 first:pt-0">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold tracking-wider text-foreground uppercase">
          {group.label}
        </span>
      </div>

      <Slider
        min={rangeMin}
        max={rangeMax}
        step={step}
        value={[currentMin, currentMax]}
        onValueChange={handleSliderChange}
        onValueCommit={handleSliderCommit}
        aria-label="Price range"
        className="my-3"
      />

      <div className="mt-2.5 flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={rangeMin}
          max={rangeMax}
          placeholder={String(rangeMin)}
          value={minInput}
          onChange={(e) => {
            setMinInput(e.target.value)
            setInputDirty(true)
          }}
          onBlur={commitInputs}
          onKeyDown={(e) => e.key === "Enter" && commitInputs()}
          aria-label="Minimum price"
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground tabular-nums focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <span className="text-muted-foreground">-</span>
        <input
          type="number"
          inputMode="numeric"
          min={rangeMin}
          max={rangeMax}
          placeholder={String(rangeMax)}
          value={maxInput}
          onChange={(e) => {
            setMaxInput(e.target.value)
            setInputDirty(true)
          }}
          onBlur={commitInputs}
          onKeyDown={(e) => e.key === "Enter" && commitInputs()}
          aria-label="Maximum price"
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground tabular-nums focus:ring-2 focus:ring-primary focus:outline-none"
        />
      </div>
    </div>
  )
}

function CheckboxSection({
  group,
  selected,
  onToggle,
}: {
  group: CheckboxFilterGroup
  selected: string[]
  onToggle: (value: string) => void
}) {
  const [open, setOpen] = useState(group.defaultOpen ?? false)
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState("")

  const filtered = query.trim()
    ? group.options.filter((opt) =>
        opt.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : group.options

  const visible =
    expanded || query.trim() ? filtered : filtered.slice(0, VISIBLE_LIMIT)
  const hasMore = !query.trim() && filtered.length > VISIBLE_LIMIT

  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-xs font-bold tracking-wide text-foreground uppercase">
          {group.label}
          {selected.length > 0 && (
            <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-extrabold text-primary">
              {selected.length}
            </span>
          )}
        </span>
        <HiChevronDown
          className={`size-4 text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="space-y-2 border-t border-border px-4 py-3">
          {group.searchable && (
            <div className="relative">
              <HiOutlineSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${group.label.toLowerCase()}...`}
                className="h-8 w-full rounded-lg border border-input bg-background pr-2.5 pl-8 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5">
            {visible.map((option) => {
              const normalizedValue = option.value.trim().toLowerCase()
              const checked = selected.some(
                (item) => item.trim().toLowerCase() === normalizedValue
              )
              const disabled =
                typeof option.count === "number" &&
                option.count === 0 &&
                !checked

              return (
                <label
                  key={option.value}
                  className={`flex items-center justify-between gap-2 rounded-md py-1 text-xs ${
                    disabled
                      ? "cursor-not-allowed opacity-45"
                      : "cursor-pointer hover:text-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => onToggle(option.value)}
                      className="size-3.5 accent-primary"
                    />
                    <span className="truncate text-foreground">
                      {option.label}
                    </span>
                  </span>
                  {typeof option.count === "number" && (
                    <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                      {option.count}
                    </span>
                  )}
                </label>
              )
            })}

            {visible.length === 0 && (
              <p className="py-1 text-xs text-muted-foreground">No match</p>
            )}
          </div>

          {hasMore && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="cursor-pointer pt-1 text-xs font-semibold text-primary hover:underline"
            >
              {expanded
                ? "Show less"
                : `Show ${filtered.length - VISIBLE_LIMIT} more`}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

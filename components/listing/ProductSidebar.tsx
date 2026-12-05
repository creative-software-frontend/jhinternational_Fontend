"use client"

import { useCallback, useEffect, useState } from "react"
import { FaTimes } from "react-icons/fa"
import { HiChevronDown, HiOutlineSearch, HiX } from "react-icons/hi"
import { Button } from "@/components/ui/button"
import type {
  ActiveFilters,
  CheckboxFilterGroup,
  FilterGroup,
  RangeFilterGroup,
} from "@/lib/types/filter"

type ProductSidebarProps = {
  isOpen: boolean
  onClose: () => void
  groups: FilterGroup[]
  active: ActiveFilters
  onToggleOption: (groupKey: string, value: string) => void
  onPriceChange: (min?: number, max?: number) => void
  onReset: () => void
}

const VISIBLE_LIMIT = 6

export default function ProductSidebar({
  isOpen,
  onClose,
  groups,
  active,
  onToggleOption,
  onPriceChange,
  onReset,
}: ProductSidebarProps) {
  const hasActiveFilters =
    active.minPrice !== undefined ||
    active.maxPrice !== undefined ||
    Object.values(active.values).some((arr) => arr.length > 0)

  return (
    <aside
      className={`lg:block ${
        isOpen
          ? "fixed inset-0 z-50 block overflow-y-auto bg-background/80 p-4 backdrop-blur-sm"
          : "hidden"
      }`}
    >
      <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
        {/* Top Header (Mobile Close + Reset) */}
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="text-sm font-bold text-foreground sm:text-base">
            Filters
          </h3>

          <div className="flex items-center gap-2">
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

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close filters"
              className="lg:hidden"
            >
              <FaTimes />
            </Button>
          </div>
        </div>

        {/* Dynamic Filter Groups */}
        <div className="space-y-3">
          {groups.map((group) =>
            group.type === "range" ? (
              <PriceSection
                key={group.key}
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
        </div>
      </div>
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
  const [minInput, setMinInput] = useState(minPrice?.toString() ?? "")
  const [maxInput, setMaxInput] = useState(maxPrice?.toString() ?? "")
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setMinInput(minPrice?.toString() ?? "")
    setMaxInput(maxPrice?.toString() ?? "")
    setDirty(false)
  }, [minPrice, maxPrice])

  const commit = useCallback(() => {
    const parsedMin = minInput.trim() === "" ? undefined : Number(minInput)
    const parsedMax = maxInput.trim() === "" ? undefined : Number(maxInput)

    let safeMin =
      parsedMin !== undefined && Number.isFinite(parsedMin)
        ? Math.max(group.min, parsedMin)
        : undefined
    let safeMax =
      parsedMax !== undefined && Number.isFinite(parsedMax)
        ? Math.min(group.max, parsedMax)
        : undefined

    if (safeMin !== undefined && safeMax !== undefined && safeMin > safeMax) {
      ;[safeMin, safeMax] = [safeMax, safeMin]
    }

    setDirty(false)
    if (safeMin !== minPrice || safeMax !== maxPrice) {
      onApply(safeMin, safeMax)
    }
  }, [minInput, maxInput, group.min, group.max, minPrice, maxPrice, onApply])

  useEffect(() => {
    if (!dirty) return
    const timer = setTimeout(commit, 400)
    return () => clearTimeout(timer)
  }, [dirty, commit])

  return (
    <div className="border-t border-border pt-3 first:border-t-0 first:pt-0">
      <div className="mb-2.5 text-xs font-bold tracking-wider text-foreground uppercase">
        {group.label}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={group.min}
          max={group.max}
          placeholder="Min"
          value={minInput}
          onChange={(e) => {
            setMinInput(e.target.value)
            setDirty(true)
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          aria-label="Minimum price"
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
        />
        <span className="text-muted-foreground">-</span>
        <input
          type="number"
          inputMode="numeric"
          min={group.min}
          max={group.max}
          placeholder="Max"
          value={maxInput}
          onChange={(e) => {
            setMaxInput(e.target.value)
            setDirty(true)
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          aria-label="Maximum price"
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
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
    <div className="border-t border-border pt-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between py-1 text-left"
      >
        <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-foreground uppercase">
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
        <div className="mt-2 space-y-2">
          {group.searchable && (
            <div className="relative">
              <HiOutlineSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${group.label.toLowerCase()}...`}
                className="h-8 w-full rounded-lg border border-border bg-background pr-2.5 pl-8 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5 text-xs">
            {visible.map((option) => {
              const checked = selected.includes(option.value)
              const disabled = option.count === 0 && !checked

              return (
                <label
                  key={option.value}
                  className={`flex items-center justify-between gap-2 rounded-md py-1 ${
                    disabled
                      ? "cursor-not-allowed opacity-45"
                      : "cursor-pointer text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => onToggle(option.value)}
                      className="size-3.5 rounded border-border text-primary accent-primary focus:ring-primary"
                    />
                    <span className="truncate">{option.label}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                    {option.count}
                  </span>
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

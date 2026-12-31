"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  useState,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
} from "react"
import { FaBars, FaChevronRight, FaTimes } from "react-icons/fa"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { Category } from "@/lib/data/Categories.data"
import { cn } from "@/lib/utils"
import type { IconType } from "react-icons"
import {
  FaBolt,
  FaCamera,
  FaDesktop,
  FaGamepad,
  FaHdd,
  FaHeadphones,
  FaKeyboard,
  FaLaptop,
  FaMemory,
  FaMicrochip,
  FaMobileAlt,
  FaNetworkWired,
  FaPrint,
  FaServer,
  FaTag,
  FaTv,
  FaWifi,
} from "react-icons/fa"

const ICON_BY_SLUG: Record<string, IconType> = {
  laptops: FaLaptop,
  laptop: FaLaptop,
  desktops: FaDesktop,
  desktop: FaDesktop,
  "computer-components": FaMicrochip,
  components: FaMicrochip,
  processors: FaMicrochip,
  processor: FaMicrochip,
  motherboard: FaMicrochip,
  motherboards: FaMicrochip,
  "graphics-cards": FaGamepad,
  ram: FaMemory,
  "power-supply": FaBolt,
  "power-supplies": FaBolt,
  "cpu-cooler": FaServer,
  "cpu-coolers": FaServer,
  "pc-case": FaDesktop,
  cases: FaDesktop,
  ssd: FaHdd,
  "storage-devices": FaHdd,
  monitors: FaTv,
  monitor: FaTv,
  accessories: FaKeyboard,
  keyboards: FaKeyboard,
  keyboard: FaKeyboard,
  networking: FaNetworkWired,
  cameras: FaCamera,
  "cc-camera": FaCamera,
  "dvr-nvr": FaCamera,
  ups: FaBolt,
  "cables-connectors": FaWifi,
  gadgets: FaMobileAlt,
  "phone-tab": FaMobileAlt,
  "office-equipments": FaPrint,
  headphones: FaHeadphones,
}

function getCategoryIcon(category: Category): IconType {
  return category.icon ?? ICON_BY_SLUG[category.slug.toLowerCase()] ?? FaTag
}

function categoryHref(category: Category): string {
  return category.href ?? `/category/${category.slug}`
}

/* ==========================================================================
   ১. CascadingSubMenu (ডেস্কটপ মাল্টি-লেভেল ৩-কলাম ফ্লাইআউট মেনু)
   - কলাম ১ (লেভেল ১): মূল সাব-ক্যাটেগরি (যেমন: Headphone & Headsets)
     * সিলেক্টেড আইটেমে গাঢ় নীল ব্যাকগ্রাউন্ড (bg-primary) ও সাদা টেক্সট
   - কলাম ২ (লেভেল ২): সিলেক্টেড লেভেল ১ এর চাইল্ড আইটেম
   - কলাম ৩ (লেভেল ৩): সিলেক্টেড লেভেল ২ এর চাইল্ড আইটেম
   ========================================================================== */
interface CascadingSubMenuProps {
  category: Category
  onClose?: () => void
}

function CascadingSubMenu({ category, onClose }: CascadingSubMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const column1Ref = useRef<HTMLDivElement>(null)
  const column2Ref = useRef<HTMLDivElement>(null)
  const column3Ref = useRef<HTMLDivElement>(null)
  const l1ItemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const l2ItemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const [column2Position, setColumn2Position] = useState({ left: 0, top: 0 })
  const [column3Position, setColumn3Position] = useState({ left: 0, top: 0 })
  const [menuSize, setMenuSize] = useState({ width: 0, height: 0 })

  // প্রাথমিকভাবে কোনো আইটেম active থাকবে না — হোভার করলেই active হবে
  const [activeL1Id, setActiveL1Id] = useState<string>("")
  const [activeL2Id, setActiveL2Id] = useState<string>("")
  const [hoveredL3Id, setHoveredL3Id] = useState<string>("")

  const activeL1 = category.children?.find((c) => c.id === activeL1Id)
  const activeL2 = activeL1?.children?.find((c) => c.id === activeL2Id)

  // L1 হোভার: শুধু L1 active হবে; L2/L3 রিসেট (auto-open/auto-active হবে না)
  const handleL1Hover = useCallback((item: Category) => {
    setActiveL1Id(item.id)
    setActiveL2Id("")
    setHoveredL3Id("")
  }, [])

  // L2 হোভার: হোভার করলেই কেবল L2 active হবে
  const handleL2Hover = useCallback((item: Category) => {
    setActiveL2Id(item.id)
    setHoveredL3Id("")
  }, [])

  // L3 হোভার
  const handleL3Hover = useCallback((item: Category) => {
    setHoveredL3Id(item.id)
  }, [])

  const handleL3Leave = useCallback(() => {
    setHoveredL3Id("")
  }, [])

  const hasL2 = Boolean(activeL1?.children && activeL1.children.length > 0)
  const hasL3 = Boolean(activeL2?.children && activeL2.children.length > 0)

  useLayoutEffect(() => {
    if (!hasL2 || !activeL1Id) return

    const menuRect = menuRef.current?.getBoundingClientRect()
    const column1Rect = column1Ref.current?.getBoundingClientRect()
    const l1Rect = l1ItemRefs.current[activeL1Id]?.getBoundingClientRect()

    if (!menuRect || !column1Rect || !l1Rect) return

    const column2Rect = column2Ref.current?.getBoundingClientRect()
    const desiredTop = l1Rect.top - menuRect.top
    const availableBottom = window.innerHeight - menuRect.top - 16
    const maxTop = column2Rect
      ? Math.max(0, availableBottom - column2Rect.height)
      : desiredTop
    const alignedTop = Math.min(desiredTop, maxTop)
    const width = column2Rect
      ? column1Rect.width + column2Rect.width - 1
      : column1Rect.width
    const height = Math.max(
      column1Rect.height,
      alignedTop + (column2Rect?.height ?? 0)
    )

    const nextColumn2Position = {
      left: Math.round(column1Rect.width - 1),
      top: Math.round(alignedTop),
    }
    setColumn2Position((prev) =>
      prev.left === nextColumn2Position.left &&
      prev.top === nextColumn2Position.top
        ? prev
        : nextColumn2Position
    )
    const nextMenuSize = {
      width: Math.round(width),
      height: Math.round(height),
    }
    setMenuSize((prev) =>
      prev.width === nextMenuSize.width && prev.height === nextMenuSize.height
        ? prev
        : nextMenuSize
    )
  }, [activeL1Id, hasL2])

  useLayoutEffect(() => {
    if (!hasL3 || !activeL2Id) return

    const menuRect = menuRef.current?.getBoundingClientRect()
    const column1Rect = column1Ref.current?.getBoundingClientRect()
    const column2Rect = column2Ref.current?.getBoundingClientRect()
    const l2Rect = l2ItemRefs.current[activeL2Id]?.getBoundingClientRect()

    if (!menuRect || !column1Rect || !column2Rect || !l2Rect) return

    const column3Rect = column3Ref.current?.getBoundingClientRect()
    const desiredTop = l2Rect.top - menuRect.top
    const availableBottom = window.innerHeight - menuRect.top - 16
    const maxTop = column3Rect
      ? Math.max(0, availableBottom - column3Rect.height)
      : desiredTop
    const alignedTop = Math.min(desiredTop, maxTop)
    const width =
      column1Rect.width + column2Rect.width + (column3Rect?.width ?? 0) - 2
    const height = Math.max(
      column1Rect.height,
      column2Rect.height,
      alignedTop + (column3Rect?.height ?? 0)
    )

    const nextColumn3Position = {
      left: Math.round(column1Rect.width + column2Rect.width - 2),
      top: Math.round(alignedTop),
    }
    setColumn3Position((prev) =>
      prev.left === nextColumn3Position.left &&
      prev.top === nextColumn3Position.top
        ? prev
        : nextColumn3Position
    )
    const nextMenuSize = {
      width: Math.round(width),
      height: Math.round(height),
    }
    setMenuSize((prev) =>
      prev.width === nextMenuSize.width && prev.height === nextMenuSize.height
        ? prev
        : nextMenuSize
    )
  }, [activeL1Id, activeL2Id, hasL3])

  // প্রতিটি কলামের কমন স্টাইল (কনটেন্ট অনুযায়ী মিনিমাল প্রস্থ ও উচ্চতা)
  const columnClass =
    "max-h-[480px] w-max shrink-0 overflow-y-auto rounded-b-md border border-border/80 bg-popover text-popover-foreground"

  return (
    <div
      ref={menuRef}
      style={
        menuSize.width
          ? { width: menuSize.width, height: menuSize.height }
          : undefined
      }
      className="relative flex items-start drop-shadow-2xl"
    >
      {/* ----------------- COLUMN 1 (Level 1) ----------------- */}
      <div ref={column1Ref} className={columnClass}>
        {category.children?.map((item) => {
          const isActive = item.id === activeL1Id
          const hasChildren = Boolean(item.children && item.children.length > 0)

          return (
            <div
              key={item.id}
              ref={(el) => {
                l1ItemRefs.current[item.id] = el
              }}
              onMouseEnter={() => handleL1Hover(item)}
              className="relative"
            >
              <Link
                href={categoryHref(item)}
                onClick={onClose}
                className={cn(
                  "flex items-center justify-between gap-3 px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors select-none",
                  isActive
                    ? "bg-primary font-medium text-primary-foreground"
                    : "text-foreground/90 hover:bg-muted/70 hover:text-foreground"
                )}
              >
                <span>{item.name}</span>
                {hasChildren && (
                  <FaChevronRight
                    className={cn(
                      "shrink-0 text-[10px]",
                      isActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground/60"
                    )}
                  />
                )}
              </Link>
            </div>
          )
        })}
      </div>

      {/* ----------------- COLUMN 2 (Level 2) ----------------- */}
      {hasL2 && (
        <div
          ref={column2Ref}
          style={{
            left: `${column2Position.left}px`,
            top: `${column2Position.top}px`,
          }}
          className={cn(columnClass, "absolute")}
        >
          {activeL1?.children?.map((item) => {
            const isActive = item.id === activeL2Id
            const hasChildren = Boolean(
              item.children && item.children.length > 0
            )

            return (
              <div
                key={item.id}
                ref={(el) => {
                  l2ItemRefs.current[item.id] = el
                }}
                onMouseEnter={() => handleL2Hover(item)}
                className="relative"
              >
                <Link
                  href={categoryHref(item)}
                  onClick={onClose}
                  className={cn(
                    "flex items-center justify-between gap-3 px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors select-none",
                    isActive
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-foreground/90 hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <span>{item.name}</span>
                  {hasChildren && (
                    <FaChevronRight
                      className={cn(
                        "shrink-0 text-[10px]",
                        isActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground/60"
                      )}
                    />
                  )}
                </Link>
              </div>
            )
          })}
        </div>
      )}

      {/* ----------------- COLUMN 3 (Level 3) ----------------- */}
      {hasL3 && (
        <div
          ref={column3Ref}
          style={{
            left: `${column3Position.left}px`,
            top: `${column3Position.top}px`,
          }}
          className={cn(columnClass, "absolute")}
          onMouseLeave={handleL3Leave}
        >
          {activeL2?.children?.map((item) => {
            const isHovered = item.id === hoveredL3Id
            const hasChildren = Boolean(
              item.children && item.children.length > 0
            )

            return (
              <div
                key={item.id}
                onMouseEnter={() => handleL3Hover(item)}
                className="relative"
              >
                <Link
                  href={categoryHref(item)}
                  onClick={onClose}
                  className={cn(
                    "flex items-center justify-between gap-3 px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors select-none",
                    isHovered
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-foreground/90 hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <span>{item.name}</span>
                  {hasChildren && (
                    <FaChevronRight
                      className={cn(
                        "shrink-0 text-[10px]",
                        isHovered
                          ? "text-primary-foreground"
                          : "text-muted-foreground/60"
                      )}
                    />
                  )}
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
// ক্যাটেগরি অনুযায়ী ড্রপডাউনের সঠিক প্রস্থ (Width) গণনা
function getDropdownWidth(category: Category): number {
  if (!category.children || category.children.length === 0) return 0
  let width = 130 // Column 1 (w-max আনুমানিক)

  const hasL2 = category.children.some((c) =>
    Boolean(c.children && c.children.length > 0)
  )
  if (hasL2) {
    width += 120 // Column 2
    const hasL3 = category.children.some((c) =>
      c.children?.some((sub) =>
        Boolean(sub.children && sub.children.length > 0)
      )
    )
    if (hasL3) {
      width += 120 // Column 3
    }
  }

  return width
}

/* ==========================================================================
   ২. DesktopCategoryNav (হরাইজন্টাল স্লাইডার বার উইথ লেফট ও রাইট অ্যারো)
   - মেনুগুলো কখনোই ভেঙে নিচে নামবে না (flex-nowrap)
   - লেফট/রাইট অ্যারো বাটনে ক্লিক করে স্মুথলি স্ক্রল করা যায়
   - ড্রপডাউন স্ক্রল কন্টেইনারের বাইরে রেন্ডার হওয়ায় কোনো ক্লিপিং হয় না
   ========================================================================== */
function DesktopCategoryNav({ categories }: { categories: Category[] }) {
  const pathname = usePathname()

  const scrollRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const [activeCategory, setActiveCategory] = useState<Category | null>(null)
  const [dropdownLeft, setDropdownLeft] = useState<number>(0)
  const [prevPathname, setPrevPathname] = useState(pathname)

  // Close any open dropdown on navigation without destroying/remounting the navbar.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setActiveCategory(null)
  }

  const clearCloseTimer = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
  }, [])

  useEffect(() => {
    clearCloseTimer()
  }, [pathname, clearCloseTimer])

  useEffect(() => {
    return () => {
      clearCloseTimer()
    }
  }, [clearCloseTimer])

  // Scroll arrows are intentionally omitted to keep the nav stable.

  // ড্রপডাউন ক্লোজ হ্যান্ডলার
  const handleClose = useCallback(() => {
    clearCloseTimer()
    setActiveCategory(null)
  }, [clearCloseTimer])

  // ক্যাটেগরি আইটেমে মাউস প্রবেশ করলে
  const handleMouseEnterItem = (category: Category) => {
    clearCloseTimer()

    if (!category.children || category.children.length === 0) {
      setActiveCategory(null)
      return
    }

    const itemEl = itemRefs.current[category.id]
    const contEl = containerRef.current

    if (itemEl && contEl) {
      const itemRect = itemEl.getBoundingClientRect()
      const contRect = contEl.getBoundingClientRect()

      const actualWidth = getDropdownWidth(category)
      const itemLeft = itemRect.left - contRect.left
      const itemRight = itemRect.right - contRect.left

      // চেক করা যে বাটনটির বাম প্রান্ত থেকে ড্রপডাউন ডানে খুললে স্ক্রিনের ভেতরে সুন্দরভাবে ফিট হয় কি না
      const screenRightRemaining = window.innerWidth - itemRect.left

      let leftPos: number

      if (screenRightRemaining >= actualWidth + 16) {
        // ডানে পর্যাপ্ত জায়গা আছে -> বাটনটির বাম প্রান্তের সোজাসুজি ড্রপডাউন ওপেন হবে
        leftPos = itemLeft
      } else {
        // ডানে জায়গা কম (যেমন: Cameras বা Gadgets) -> বাটনটির ডান প্রান্তের সোজাসুজি ড্রপডাউন অ্যালাইন হবে
        leftPos = itemRight - actualWidth

        // যদি স্ক্রিনের বাম প্রান্তের বাইরে যাওয়ার ঝুঁকি থাকে
        const minAllowedLeft = -contRect.left + 16
        if (leftPos < minAllowedLeft) {
          leftPos = minAllowedLeft
        }
      }

      setDropdownLeft(Math.round(leftPos))
    }

    setActiveCategory(category)
  }

  // ক্যাটেগরি আইটেম থেকে মাউস সরে গেলে
  const handleMouseLeaveItem = () => {
    clearCloseTimer()
    closeTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null)
    }, 120)
  }

  // ড্রপডাউনে মাউস প্রবেশ করলে বন্ধ হওয়া থামাবে
  const handleDropdownMouseEnter = () => {
    clearCloseTimer()
  }

  // ড্রপডাউন থেকে মাউস বের হলে
  const handleDropdownMouseLeave = () => {
    clearCloseTimer()
    closeTimeoutRef.current = setTimeout(() => {
      setActiveCategory(null)
    }, 120)
  }

  return (
    <div
      ref={containerRef}
      className="relative flex w-full min-w-0 items-center"
    >
      {/* বাম পাশের স্ক্রল অ্যারো বাটন */}
      {/* {canScrollLeft && (
        <div className="absolute left-0 z-30 flex items-center bg-linear-to-r from-card via-card/90 to-transparent pr-6">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={scrollLeftAction}
            aria-label="Scroll left categories"
            className="size-7 cursor-pointer rounded-full border border-border/80 bg-background/95 shadow-md transition-all hover:bg-primary hover:text-primary-foreground"
          >
            <FaChevronLeft className="size-3" />
          </Button>
        </div>
      )} */}

      <div
        ref={scrollRef}
        className="flex w-full [scrollbar-width:none] items-center gap-0.5 overflow-x-auto scroll-smooth px-1 py-1 whitespace-nowrap [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => {
          const isOpen = activeCategory?.id === category.id

          return (
            <div
              key={category.id}
              ref={(el) => {
                itemRefs.current[category.id] = el
              }}
              onMouseEnter={() => handleMouseEnterItem(category)}
              onMouseLeave={handleMouseLeaveItem}
              className="relative shrink-0"
            >
              <Link
                href={categoryHref(category)}
                onClick={handleClose}
                className={cn(
                  "relative flex items-center px-3.5 py-2.5 text-xs font-semibold transition-colors select-none xl:text-[13px]",
                  isOpen ? "font-bold text-primary" : "hover:text-primary"
                )}
              >
                {/* অ্যাক্টিভ ইন্ডিকেটর বার */}
                {isOpen && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.75 animate-in bg-primary duration-150 fade-in-50"
                    aria-hidden="true"
                  />
                )}
                <span>{category.name}</span>
              </Link>
            </div>
          )
        })}
      </div>

      {/* ডান পাশের স্ক্রল অ্যারো বাটন */}
      {/* {canScrollRight && (
        <div className="absolute right-0 z-30 flex items-center bg-linear-to-l from-card via-card/90 to-transparent pl-6">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={scrollRightAction}
            aria-label="Scroll right categories"
            className="size-7 cursor-pointer rounded-full border border-border/80 bg-background/95 shadow-md transition-all hover:bg-primary hover:text-primary-foreground"
          >
            <FaChevronRight className="size-3" />
          </Button>
        </div>
      )} */}

      {/* ড্রপডাউন মেনু (স্ক্রল কন্টেইনারের বাইরে থাকায় কোনো ক্লিপিং হয় না) */}
      {activeCategory &&
        activeCategory.children &&
        activeCategory.children.length > 0 && (
          <div
            style={{ left: `${dropdownLeft}px` }}
            onMouseEnter={handleDropdownMouseEnter}
            onMouseLeave={handleDropdownMouseLeave}
            className="absolute top-full z-50 animate-in pt-0 duration-150 fade-in-50 zoom-in-95"
          >
            <CascadingSubMenu
              key={activeCategory.id}
              category={activeCategory}
              onClose={handleClose}
            />
          </div>
        )}
    </div>
  )
}

/* ==========================================================================
   ৩. MobileCategoryLinks (মোবাইল ড্রয়ারের জন্য একর্ডিয়ন ভিউ)
   ========================================================================== */
function MobileCategoryLinks({
  items,
  onClose,
}: {
  items: Category[]
  onClose: () => void
}) {
  return (
    <Accordion
      type="multiple"
      className="w-full overflow-visible rounded-none border-0"
    >
      {items.map((category) => {
        const Icon = getCategoryIcon(category)
        const hasChildren = Boolean(
          category.children && category.children.length > 0
        )

        if (!hasChildren) {
          return (
            <div
              key={category.id}
              className="flex min-h-10 items-center border-b border-border last:border-b-0"
            >
              <SheetClose asChild>
                <Link
                  href={categoryHref(category)}
                  onClick={onClose}
                  className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-xs font-medium text-foreground no-underline transition-colors hover:bg-muted hover:text-primary"
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{category.name}</span>
                </Link>
              </SheetClose>
            </div>
          )
        }

        return (
          <AccordionItem
            key={category.id}
            value={category.id}
            className="border-0 border-b border-border last:border-b-0 data-open:bg-transparent"
          >
            <div className="mr-3 flex min-h-10 items-center">
              <SheetClose asChild>
                <Link
                  href={categoryHref(category)}
                  onClick={onClose}
                  className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted hover:text-primary"
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{category.name}</span>
                </Link>
              </SheetClose>
              <AccordionTrigger
                aria-label={`Expand ${category.name}`}
                className="w-9 shrink-0 justify-center gap-0 px-0 py-2 hover:no-underline"
              />
            </div>
            <AccordionContent className="px-0 pb-0 pl-3">
              <MobileCategoryLinks
                items={category.children ?? []}
                onClose={onClose}
              />
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}

/* ==========================================================================
   ৪. MobileCategoryNav (মোবাইল ড্রয়ার কম্পোনেন্ট)
   ========================================================================== */
function MobileCategoryNav({ categories }: { categories: Category[] }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2 border-primary/20 text-xs font-semibold text-foreground hover:text-primary"
        >
          <FaBars className="size-3.5 text-primary" aria-hidden="true" />
          <span>All Categories</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="h-dvh max-h-dvh w-[min(88vw,21rem)] max-w-none gap-0 rounded-none border-none bg-background p-0"
      >
        <SheetHeader className="flex-row items-center justify-between gap-2 rounded-t-none bg-primary px-4 py-3 text-primary-foreground">
          <div className="flex min-w-0 items-center gap-2.5">
            <FaBars aria-hidden="true" />
            <SheetTitle className="truncate text-sm font-bold text-primary-foreground">
              All Categories
            </SheetTitle>
          </div>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Close categories"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
            >
              <FaTimes />
            </Button>
          </SheetClose>
        </SheetHeader>
        <nav
          aria-label="Product categories"
          className="min-h-0 flex-1 overflow-y-auto bg-background px-1 py-1"
        >
          <MobileCategoryLinks
            items={categories}
            onClose={() => setIsOpen(false)}
          />
        </nav>
      </SheetContent>
    </Sheet>
  )
}

/* ==========================================================================
   ৫. CategoriesSidebar (মেইন এক্সপোর্ট)
   - ডেস্কটপে: স্মুথ হরাইজন্টাল স্লাইডার উইথ লেফট ও রাইট অ্যারো + ক্যাসকেডিং ৩-লেভেল মেনু
   - মোবাইলে: রেসপনসিভ ক্যাটেগরি ড্রয়ার
   ========================================================================== */
export default function CategoriesSidebar({
  categories = [],
}: {
  categories?: Category[]
}) {
  return (
    <>
      {/* Desktop view */}
      <div className="hidden w-full min-w-0 items-center md:flex">
        <DesktopCategoryNav categories={categories} />
      </div>

      {/* Mobile view */}
      <div className="md:hidden">
        <MobileCategoryNav categories={categories} />
      </div>
    </>
  )
}

import Link from "next/link"
import { Card } from "@/components/ui/card"
import {
  FaLaptop,
  FaFan,
  FaDesktop,
  FaMicrochip,
  FaServer,
  FaHdd,
  FaMemory,
  FaTv,
  FaWifi,
  FaPrint,
  FaFire,
  FaWater,
  FaClock,
  FaVideo,
  FaArrowRight,
} from "react-icons/fa"

export default function FeaturedCategories() {
  const categories = [
    { name: "Laptop", icon: FaLaptop, href: "/category/laptop" },
    { name: "Power Supply", icon: FaFan, href: "/category/power-supply" },
    { name: "Desktop", icon: FaDesktop, href: "/category/desktop" },
    { name: "Processor", icon: FaMicrochip, href: "/category/processor" },
    { name: "Motherboard", icon: FaServer, href: "/category/motherboard" },
    { name: "SSD", icon: FaHdd, href: "/category/ssd" },
    {
      name: "Graphics Card",
      icon: FaMicrochip,
      href: "/category/graphics-card",
    },
    { name: "RAM", icon: FaMemory, href: "/category/ram" },
    { name: "Television", icon: FaTv, href: "/category/television" },
    { name: "Router", icon: FaWifi, href: "/category/router" },
    { name: "Monitor", icon: FaDesktop, href: "/category/monitor" },
    { name: "Printer", icon: FaPrint, href: "/category/printer" },
    { name: "Smart Watch", icon: FaClock, href: "/category/smart-watch" },
    { name: "WiFi Cam", icon: FaVideo, href: "/category/wifi-cam" },
  ]

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row">
        <div className="">
          <h2 className="font-heading text-2xl font-extrabold tracking-tight text-foreground">
            Featured Categories
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore our wide range of tech products
          </p>
        </div>
        <Link
          href="/category"
          className="inline-flex items-end gap-1 text-xs font-bold text-primary transition-all hover:underline"
        >
          <span>View All Category</span>
          <FaArrowRight />
        </Link>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-2 gap-4 pb-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
        {categories.map((category, index) => {
          const IconComponent = category.icon
          return (
            <Link key={index} href={category.href}>
              <div className="group flex cursor-pointer flex-col items-center justify-center gap-0 rounded-xl p-4 text-center transition-all">
                {/* <Card className="group flex cursor-pointer flex-col items-center justify-center gap-0 rounded-xl border-border bg-card p-4 text-center shadow-sm transition-all hover:border-primary/50 hover:shadow-md"> */}
                <div className="mb-2 flex w-fit items-center justify-center rounded-full p-4 text-foreground/80 transition-colors">
                  {/* <div className="mb-2 flex size-20 w-fit items-center justify-center rounded-full bg-surface-container p-4 text-foreground/80 transition-colors group-hover:text-primary"> */}
                  <IconComponent className="size-14" />
                </div>
                <span className="line-clamp-1 text-xs font-bold text-foreground transition-colors group-hover:text-primary">
                  {category.name}
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

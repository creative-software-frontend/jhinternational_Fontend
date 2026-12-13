import { Category } from "./data/Categories.data"

export { cn } from "cn"
export function findCategoryPath(
  nodes: Category[],
  targetHref: string,
  parentPath: Category[] = []
): Category[] | null {
  for (const category of nodes) {
    const path = [...parentPath, category]
    if (category.slug === targetHref) return path

    const nestedPath = findCategoryPath(
      category.children ?? [],
      targetHref,
      path
    )
    if (nestedPath) return nestedPath
  }

  return null
}

export function findCategoryPathBySlugs(
  nodes: Category[],
  slugs: string[]
): Category[] | null {
  if (slugs.length === 0) return null

  let level = nodes
  const path: Category[] = []

  for (const slug of slugs) {
    const next = level.find(
      (category) => category.slug.toLowerCase() === slug.toLowerCase()
    )
    if (!next) {
      path.length = 0
      break
    }
    path.push(next)
    level = next.children ?? []
  }

  if (path.length === slugs.length) return path

  // Direct links may use a single leaf slug (for example `/category/ssd`).
  // Resolve those against the full tree so the title and breadcrumbs stay
  // accurate instead of falling back to the raw URL slug.
  const lastSlug = slugs.at(-1)?.toLowerCase()
  if (!lastSlug) return null

  return findCategoryPath(nodes, lastSlug)
}

export function formatSlug(slug: string) {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

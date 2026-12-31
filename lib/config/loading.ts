export type LoadingVariant = "loader" | "skeleton"

/**
 * Single reversible switch for the loading experience.
 * Set to "skeleton" to restore every original skeleton fallback without
 * deleting or reverting any skeleton files.
 */
export const LOADING_VARIANT: LoadingVariant = "loader"

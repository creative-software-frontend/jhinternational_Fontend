import { SITE_CONFIG } from "@/lib/config/site.config"

export const STORAGE_KEYS = {
  CART: `${SITE_CONFIG.storageKeyPrefix}_cart`,
  FAVORITES: `${SITE_CONFIG.storageKeyPrefix}_favorites`,
  PC_BUILD: `${SITE_CONFIG.storageKeyPrefix}_pc_build`,
  CC_BUILD: `${SITE_CONFIG.storageKeyPrefix}_cc_build`,
  COMPARE: `${SITE_CONFIG.storageKeyPrefix}_compare`,
  AUTH_USER: `${SITE_CONFIG.storageKeyPrefix}_user`,
  AUTH_TOKEN: `${SITE_CONFIG.storageKeyPrefix}_token`,
  MOCK_ORDERS: `${SITE_CONFIG.storageKeyPrefix}_mock_orders`,
} as const

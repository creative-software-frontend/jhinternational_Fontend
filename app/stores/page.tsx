import { SITE_CONFIG } from "@/lib/config/site.config"
import { getCompanySettings } from "@/lib/api/settings.api"
import StoresClient, { type StoreLocationView } from "./StoresClient"

export const dynamic = "force-dynamic"

export default async function StoreLocatorPage() {
  const settings = await getCompanySettings({ fresh: true })

  const stores: StoreLocationView[] = SITE_CONFIG.stores.map((store, index) => {
    if (index !== 0) {
      return {
        id: store.id,
        name: store.name,
        address: store.address,
        phone: store.phone,
        hours: store.hours,
        area: store.area,
        image: store.image,
        features: [...store.features],
      }
    }

    const addressChanged = settings.address !== store.address
    return {
      id: store.id,
      name: settings.officeName,
      address: settings.address,
      phone: settings.hotlineShort,
      hours: settings.officeHours,
      area: addressChanged ? "Head Office" : store.area,
      image: store.image,
      features: [...store.features],
    }
  })

  return <StoresClient stores={stores} />
}

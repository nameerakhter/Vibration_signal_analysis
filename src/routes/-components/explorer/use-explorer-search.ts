import { getRouteApi } from '@tanstack/react-router'

import type { Search } from './search'

const route = getRouteApi('/explorer')

export type UpdateSearch = (patch: Partial<Search>, options?: { keepHistory: boolean }) => void

/** Settings replace the history entry; a zoom adds one, so that Back undoes it. */
export function useExplorerSearch(): [Search, UpdateSearch] {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const update: UpdateSearch = (patch, options) => {
    void navigate({
      search: (previous) => ({ ...previous, ...patch }),
      replace: !options?.keepHistory,
      resetScroll: false,
    })
  }
  return [search, update]
}

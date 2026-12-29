import { useEffect } from 'react'

const SITE = 'College Compass'

/** Names the browser tab. Leave the title out while it is still loading. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE} | Alliance University map`
  }, [title])
}

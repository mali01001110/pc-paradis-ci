import { createContext, useContext } from 'react'

type RegisterNightHero = (element: HTMLElement | null) => void

const noop: RegisterNightHero = () => {}

/**
 * MainLayout provides this: it keeps its sticky header in night glass while
 * the registered band is under it. Outside the layout (unit tests, the
 * dashboards) registering does nothing.
 */
export const NightHeroContext = createContext<RegisterNightHero>(noop)

/**
 * Callback ref for a page's dark top band (pulled up under the header with
 * `-mt-[65px] pt-[65px]`). React calls it with the element on mount and with
 * null on unmount, so lazily loaded pages register as soon as they render.
 */
export function useNightHeroRef(): RegisterNightHero {
  return useContext(NightHeroContext)
}

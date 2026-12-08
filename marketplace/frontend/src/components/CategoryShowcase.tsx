import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Armchair,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Cable,
  CarFront,
  CircuitBoard,
  Computer,
  Cpu,
  Droplets,
  Fan,
  Gamepad,
  Gamepad2,
  HardDrive,
  Headphones,
  Joystick,
  Keyboard,
  Laptop,
  LaptopMinimal,
  Lightbulb,
  MemoryStick,
  Microchip,
  MicVocal,
  Monitor,
  MonitorCog,
  MonitorSmartphone,
  Mouse,
  MousePointer2,
  Package,
  PackageOpen,
  PcCase,
  Snowflake,
  Table2,
  Usb,
  Webcam,
  type LucideIcon,
} from 'lucide-react'
import { Skeleton } from '@/components/ui/Skeleton'
import type { Category } from '@/types/product'
import { cn } from '@/lib/utils'
import { routes } from '@/lib/routes'

const ICON_MAP: Record<string, LucideIcon> = {
  cpu: Cpu,
  gpu: MonitorCog,
  'carte-mere': CircuitBoard,
  ram: MemoryStick,
  stockage: HardDrive,
  alimentation: BatteryCharging,
  boitier: PcCase,
  ventilateurs: Fan,
  watercooling: Droplets,
  'refroidissement-a-air': Snowflake,
  ecrans: Monitor,
  claviers: Keyboard,
  souris: Mouse,
  casques: Headphones,
  manettes: Gamepad2,
  volants: CarFront,
  joysticks: Joystick,
  microphones: MicVocal,
  webcams: Webcam,
  cables: Cable,
  'cables-rgb': Lightbulb,
  adaptateurs: Usb,
  'accessoires-pc': Laptop,
  'tables-gaming': Table2,
  'chaises-gaming': Armchair,
  'tapis-de-souris': MousePointer2,
  'uc-gamer': Computer,
  'laptop-gamer': LaptopMinimal,
  'console-portable': Gamepad,
  'composants-internes': Microchip,
  'composants-externes': Computer,
  accessoires: PackageOpen,
  'pc-complets': MonitorSmartphone,
  storage: HardDrive,
  monitor: Monitor,
  peripherals: Keyboard,
  case: PcCase,
  psu: BatteryCharging,
  cooling: Snowflake,
  networking: Usb,
  audio: Headphones,
  webcam: Webcam,
}

export function catIcon(slug: string): LucideIcon {
  return ICON_MAP[slug] ?? Package
}

// What shoppers scan for in each aisle, shown under a tile's name. Slugs
// without a hint simply show the name.
const TILE_HINTS: Record<string, string> = {
  cpu: 'Intel · AMD',
  gpu: 'RTX · Radeon · Arc',
  'carte-mere': 'ATX · mATX · ITX',
  ram: 'DDR4 · DDR5',
  stockage: 'SSD · NVMe · HDD',
  alimentation: 'Modulaires · 80 Plus',
  boitier: 'Verre trempé · RGB',
  ventilateurs: '120 · 140 mm · RGB',
  watercooling: 'AIO · custom',
  'refroidissement-a-air': 'Ventirads · ventilateurs CPU',
}

const TILE_GRID = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5'

export interface FlatCategory {
  id: string
  name: string
  slug: string
  parentName: string
}

type CategoryShowcaseVariant = 'card' | 'tile'

interface CategoryShowcaseProps {
  categories: FlatCategory[]
  loading?: boolean
  activeSlug?: string
  onSelect?: (slug: string) => void
  className?: string
  variant?: CategoryShowcaseVariant
}

export function flattenCategories(tree: Category[]): FlatCategory[] {
  return tree.flatMap((parent) =>
    (parent.children ?? []).length > 0
      ? parent.children!.map((child) => ({
          id: child.id,
          name: child.name,
          slug: child.slug,
          parentName: parent.name,
        }))
      : [
          {
            id: parent.id,
            name: parent.name,
            slug: parent.slug,
            parentName: '',
          },
        ]
  )
}

export function CategoryShowcaseSkeleton({
  count = 12,
  variant = 'card',
}: {
  count?: number
  variant?: CategoryShowcaseVariant
}) {
  if (variant === 'tile') {
    return (
      <div className={TILE_GRID} aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="glass-card flex min-h-[8.25rem] flex-col justify-between rounded-2xl p-4 sm:p-5"
          >
            <Skeleton className="size-10 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-4 flex flex-col items-center gap-2">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

export function CategoryShowcase({
  categories,
  loading,
  activeSlug,
  onSelect,
  className,
  variant = 'card',
}: CategoryShowcaseProps) {
  if (loading) {
    return <CategoryShowcaseSkeleton variant={variant} />
  }

  if (variant === 'tile') {
    return (
      <ul role="list" className={cn(TILE_GRID, className)}>
        {categories.map((cat) => (
          <li key={cat.slug} className="flex">
            <CategoryTile cat={cat} activeSlug={activeSlug} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className={cn('grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4', className)}>
      {categories.map((cat) => (
        <CategoryCard key={cat.slug} cat={cat} activeSlug={activeSlug} onSelect={onSelect} />
      ))}
    </div>
  )
}

function CategoryCard({ cat, activeSlug, onSelect }: { cat: FlatCategory; activeSlug?: string; onSelect?: (slug: string) => void }) {
  const Icon = useMemo(() => catIcon(cat.slug), [cat.slug])
  return (
    <Link
      to={routes.category(cat.slug)}
      onClick={onSelect ? () => onSelect(cat.slug) : undefined}
      className={cn(
        'card card-interactive p-4 flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]',
        activeSlug === cat.slug && 'border-primary-500 dark:border-primary-400'
      )}
    >
      <div className="mb-2 text-primary-500">
        <Icon size={28} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <div className="font-semibold text-sm text-gray-900 dark:text-white mb-0.5">{cat.name}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{cat.parentName}</div>
    </Link>
  )
}

function CategoryTile({ cat, activeSlug, onSelect }: { cat: FlatCategory; activeSlug?: string; onSelect?: (slug: string) => void }) {
  const Icon = catIcon(cat.slug)
  const hint = TILE_HINTS[cat.slug]
  const isActive = activeSlug === cat.slug
  return (
    <Link
      to={routes.category(cat.slug)}
      onClick={onSelect ? () => onSelect(cat.slug) : undefined}
      // The name alone: the spec hint is a visual aid, not part of the label.
      aria-label={cat.name}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group relative flex min-h-[8.25rem] w-full flex-col justify-between overflow-hidden rounded-2xl p-4 sm:p-5',
        // Frosted glass over the homepage aurora (see .glass-card in index.css).
        'glass-card',
        'transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_0_0_1px_rgba(124,58,237,0.14),0_24px_44px_-22px_rgba(76,29,149,0.45)]',
        'dark:hover:border-primary-400/30 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_0_0_1px_rgba(167,139,250,0.12),0_24px_48px_-24px_rgba(0,0,0,0.95)]',
        'active:translate-y-0 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f0a1e]',
        isActive && 'border-primary-500 ring-1 ring-primary-500 dark:border-primary-400 dark:ring-primary-400'
      )}
    >
      {/* The page's horizon motif: a neon edge that lights up on hover. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary-400/80 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />
      <span className="flex items-start justify-between gap-2">
        {/* A small glass well for the icon, lit from above. */}
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary-100 bg-gradient-to-b from-white to-primary-50 text-primary-600 shadow-[inset_0_1px_0_#fff,0_6px_14px_-8px_rgba(124,58,237,0.45)] dark:border-primary-400/20 dark:from-primary-400/20 dark:to-primary-500/5 dark:text-primary-300 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
          <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <ArrowUpRight
          size={16}
          aria-hidden="true"
          className="-translate-x-1 translate-y-1 text-gray-400 opacity-0 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 dark:text-gray-500"
        />
      </span>
      <span className="mt-6 block">
        <span className="block font-display text-[15px] font-semibold leading-snug text-gray-900 text-balance dark:text-white">
          {cat.name}
        </span>
        {hint && (
          <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">{hint}</span>
        )}
      </span>
    </Link>
  )
}

export function CategoryShowcaseFooter({ visibleCount }: { visibleCount: number }) {
  return (
    <div className="mt-6 text-center">
      <Link
        to="/categories"
        className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 inline-flex items-center gap-1"
      >
        Toutes les catégories ({visibleCount})
        <ArrowRight size={14} />
      </Link>
    </div>
  )
}

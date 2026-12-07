export interface ProductImage {
  id: string
  image: string
  /** `url 400w, url 800w` — empty for images uploaded before renditions. */
  srcset?: string
  /** Written by the backend from the listing when the seller leaves it blank. */
  alt_text?: string
  /** Intrinsic size of `image`, so the markup can reserve the right box. */
  width?: number
  height?: number
  is_primary: boolean
  sort_order: number
}

/** How complete a listing's description is. Seller and moderator views only. */
export interface DescriptionQuality {
  words: number
  is_thin: boolean
  minimum_words: number
}

export interface ProductAttributeValue {
  id: string
  key: string
  label: string
  value: string | number | boolean | string[]
}

export interface Product {
  id: string
  slug: string
  title: string
  model: string
  description: string
  description_quality?: DescriptionQuality
  price: number
  price_fcfa?: number
  currency: 'FCFA' | 'EUR' | 'USD'
  condition: 'NEUF' | 'OCCASION' | 'RECONDITIONNE' | 'UTILISE'
  condition_display: string
  status: 'AVAILABLE' | 'SOLD' | 'HIDDEN' | 'PENDING_REVIEW' | 'REJECTED'
  status_display: string
  city: string
  commune: string
  phone: string
  whatsapp: string
  views_count: number
  is_deleted?: boolean
  seller_id?: string
  brand_id?: string
  category_id?: string
  brand_name?: string
  category_name?: string
  category_slug?: string
  seller_name?: string
  /** Real shop slug from the API — never guessed from the seller's name. */
  shop_slug?: string | null
  shop_name?: string | null
  images: ProductImage[]
  attributes: ProductAttributeValue[]
  image?: string
  created_at: string
  updated_at: string
}

export interface ProductListResponse {
  count: number
  next: string | null
  previous: string | null
  results: Product[]
}

export interface ProductCreatePayload {
  title: string
  category_id: string
  brand_id?: string
  model?: string
  description?: string
  price: number
  condition: string
  city?: string
  commune?: string
  phone?: string
  whatsapp?: string
}

export interface AttributeDefinition {
  id: string
  key: string
  label: string
  value_type: 'text' | 'number' | 'boolean' | 'select' | 'multiselect'
  unit: string
  options: string[] | null
  required: boolean
  filterable: boolean
  sort_order: number
}

/** One filterable facet from GET /categories/<slug>/filter-options/. */
export interface FilterOption {
  key: string
  label: string
  value_type: AttributeDefinition['value_type']
  unit: string
  options: (string | number)[]
  values: (string | number | boolean)[]
}

export interface FilterOptionsResponse {
  category: string
  filters: FilterOption[]
}

export interface Category {
  id: string
  name: string
  slug: string
  parent: string | null
  /** Intro shown above the listing grid; editable in the Django admin. */
  description: string
  /** Optional longer buying guide shown below the grid. */
  guide?: string
  icon: string
  sort_order: number
  children?: Category[]
  attributes?: AttributeDefinition[]
}

/** GET /products/facets/ — filter values that have published listings. */
export interface ProductFacets {
  brands: { slug: string; name: string; count: number }[]
  cities: { name: string; count: number }[]
  conditions: { value: Product['condition']; count: number }[]
  /** Published listings per category slug (not scoped by ?category). */
  categories: Record<string, number>
}

export interface Brand {
  id: string
  name: string
  slug: string
}

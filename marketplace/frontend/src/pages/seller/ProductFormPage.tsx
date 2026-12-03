import { useQuery, useMutation } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ArrowLeft } from 'lucide-react'
import { productService, categoryService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import ImageUploadZone from '@/components/ImageUploadZone'
import type { AttributeDefinition, Category, ProductCreatePayload, ProductImage } from '@/types/product'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { LoadingState } from '@/components/ui/LoadingState'
import { FormAlert } from '@/components/ui/FormAlert'

const CONDITIONS = [
  { value: 'NEUF', label: 'Neuf' },
  { value: 'OCCASION', label: 'Occasion' },
  { value: 'RECONDITIONNE', label: 'Reconditionné' },
  { value: 'UTILISE', label: 'Utilisé' },
]

const MAX_IMAGES = 5

interface FormState {
  title: string
  model: string
  description: string
  price: string
  condition: string
  city: string
  commune: string
  phone: string
  whatsapp: string
  category_id: string
  brand_id: string
}

const EMPTY_FORM: FormState = {
  title: '',
  model: '',
  description: '',
  price: '',
  condition: 'NEUF',
  city: 'Abidjan',
  commune: '',
  phone: '',
  whatsapp: '',
  category_id: '',
  brand_id: '',
}

export default function ProductFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id

  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [categorySlug, setCategorySlug] = useState('')
  const [attrValues, setAttrValues] = useState<Record<string, unknown>>({})
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [deletedImages, setDeletedImages] = useState<string[]>([])
  const [existingImages, setExistingImages] = useState<ProductImage[]>([])
  const [deletingIds, setDeletingIds] = useState<string[]>([])
  const [reordering, setReordering] = useState(false)
  const [error, setError] = useState('')
  const [customBrand, setCustomBrand] = useState('')

  const { data: tree } = useQuery({
    queryKey: ['category-tree'],
    queryFn: async () => (await categoryService.getTree()).data,
  })
  const { data: brands } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => (await categoryService.getBrands()).data,
  })
  const { data: product } = useQuery({
    queryKey: ['my-product', id],
    queryFn: async () => (await productService.getMyProduct(id!)).data,
    enabled: isEdit,
  })
  const { data: attributes } = useQuery({
    queryKey: ['category-attributes', categorySlug],
    queryFn: async () => (await categoryService.getAttributes(categorySlug)).data,
    enabled: !!categorySlug,
  })

  useEffect(() => {
    if (isEdit && product && tree) {
      setForm({
        title: product.title,
        model: product.model,
        description: product.description,
        price: String(product.price),
        condition: product.condition,
        city: product.city,
        commune: product.commune,
        phone: product.phone,
        whatsapp: product.whatsapp,
        category_id: product.category_id ?? '',
        brand_id: product.brand_id ?? '',
      })
      setCategorySlug(product.category_slug ?? '')
      setExistingImages(product.images ?? [])
    }
  }, [isEdit, product, tree])

  useEffect(() => {
    if (isEdit && product && attributes) {
      const initial: Record<string, unknown> = {}
      for (const a of product.attributes) {
        const def = attributes.find((d) => d.key === a.key)
        if (def) initial[def.id] = a.value
      }
      setAttrValues(initial)
    }
  }, [isEdit, product, attributes])

  const submitMutation = useMutation({
    mutationFn: async () => {
      let brandId = form.brand_id
      if (brandId === 'custom' && customBrand.trim()) {
        const created = await categoryService.createBrand({ name: customBrand.trim() })
        brandId = created.data.id
      }
      const payload: ProductCreatePayload = {
        title: form.title.trim(),
        category_id: form.category_id,
        brand_id: brandId || undefined,
        model: form.model || undefined,
        description: form.description || undefined,
        price: Number(form.price),
        condition: form.condition,
        city: form.city || undefined,
        commune: form.commune || undefined,
        phone: form.phone || undefined,
        whatsapp: form.whatsapp || undefined,
      }
      const productId =
        isEdit && product ? product.id : (await productService.createProduct(payload)).data.id
      const filled = visibleAttributes.filter((def) => {
        const v = attrValues[def.id]
        if (Array.isArray(v)) return v.length > 0
        return v !== undefined && v !== '' && v !== false
      })
      if (filled.length > 0) {
        await productService.setAttributes(
          productId,
          filled.map((def) => ({
            attribute: def.id,
            value:
              def.value_type === 'number' ? Number(attrValues[def.id]) : attrValues[def.id],
          }))
        )
      }
      if (imageFiles.length > 0) {
        await productService.uploadImages(productId, imageFiles)
      }
      for (const imageId of deletedImages) {
        await productService.deleteImage(productId, imageId)
      }
      if (existingImages.length > 1) {
        await productService.reorderImages(
          productId,
          existingImages.map((img) => img.id)
        )
      }
    },
    onSuccess: () => {
      void navigate('/seller/products')
    },
    onError: (err) => setError(getErrorMessage(err)),
  })

  const STORAGE_VISIBILITY: Record<string, Record<string, string[]>> = {
    'SSD NVMe': {
      hidden: ['rpm'],
    },
    'SSD SATA': {
      hidden: ['rpm', 'pcie_gen', 'nand'],
    },
    HDD: {
      hidden: ['pcie_gen', 'read_speed', 'write_speed', 'dram', 'tbw', 'nand'],
    },
  }

  const isAttributeVisible = (def: AttributeDefinition): boolean => {
    const storageType = Object.entries(attrValues).find(([defId]) => {
      const d = (attributes ?? []).find((a) => a.id === defId)
      return d?.key === 'storage_type'
    })?.[1] as string | undefined
    if (!storageType || !categorySlug || categorySlug !== 'stockage') return true
    const rule = STORAGE_VISIBILITY[storageType]
    if (!rule) return true
    return !rule.hidden.includes(def.key)
  }

  const visibleAttributes = (attributes ?? []).filter(isAttributeVisible)

  const missingRequired = visibleAttributes.some((def) => {
    if (!def.required) return false
    const v = attrValues[def.id]
    if (Array.isArray(v)) return v.length === 0
    return v === undefined || v === '' || v === false
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.title.trim() || !form.category_id || !form.price) {
      setError('Veuillez remplir le titre, la catégorie et le prix.')
      return
    }
    if (form.brand_id === 'custom' && !customBrand.trim()) {
      setError('Veuillez entrer le nom de la marque personnalisée.')
      return
    }
    if (missingRequired) {
      setError('Veuillez remplir toutes les caractéristiques obligatoires.')
      return
    }
    submitMutation.mutate()
  }

  const flattenCategories = (nodes: Category[]): Category[] => {
    const flat: Category[] = []
    const walk = (list: Category[]) => {
      for (const node of list) {
        flat.push(node)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(nodes)
    return flat
  }

  const allCategories = flattenCategories(tree ?? [])

  const handleCategoryChange = (value: string) => {
    const cat = allCategories.find((c) => c.id === value)
    setForm({ ...form, category_id: value })
    setCategorySlug(cat?.slug ?? '')
    setAttrValues({})
  }

  const handleDeleteExisting = async (imageId: string) => {
    if (!product) return
    setDeletingIds((prev) => [...prev, imageId])
    try {
      await productService.deleteImage(product.id, imageId)
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId))
      setDeletedImages((prev) => [...prev, imageId])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setDeletingIds((prev) => prev.filter((id) => id !== imageId))
    }
  }

  const handleReorderExisting = async (order: string[]) => {
    setReordering(true)
    const current = [...existingImages]
    const reordered = order
      .map((id) => current.find((img) => img.id === id))
      .filter((img): img is ProductImage => !!img)
    const primaryId = reordered[0]?.id
    const withPrimary = reordered.map((img) => ({
      ...img,
      is_primary: img.id === primaryId,
    }))
    setExistingImages(withPrimary)
    try {
      if (product) await productService.reorderImages(product.id, order)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setReordering(false)
    }
  }

  const attrLabel = (def: AttributeDefinition) =>
    `${def.label}${def.unit ? ' (' + def.unit + ')' : ''}`

  const renderAttributeField = (def: AttributeDefinition) => {
    const value = attrValues[def.id]
    if (def.value_type === 'boolean') {
      return (
        <label
          key={def.id}
          className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer"
        >
          <input
            type="checkbox"
            checked={value === true}
            onChange={(e) => setAttrValues({ ...attrValues, [def.id]: e.target.checked })}
            className="size-4 rounded accent-primary-600"
          />
          {attrLabel(def)}
        </label>
      )
    }
    if (def.value_type === 'multiselect') {
      const selected = Array.isArray(value) ? (value as string[]) : []
      return (
        <fieldset key={def.id}>
          <legend className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            {attrLabel(def)} {def.required && <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>}
          </legend>
          <div className="flex flex-wrap gap-2">
            {(def.options ?? []).map((opt) => {
              const checked = (Array.isArray(value) ? value : []).includes(opt)
              return (
                <label
                  key={opt}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-[#0f0a1e] ${
                    checked
                      ? 'bg-primary-600 text-white border-primary-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                      : 'border-gray-900/10 bg-white/70 text-gray-700 hover:border-primary-300 hover:bg-primary-50 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-gray-300 dark:hover:border-primary-400/40 dark:hover:bg-white/[0.08]'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={(e) => {
                      const current = Array.isArray(attrValues[def.id])
                        ? (attrValues[def.id] as string[])
                        : []
                      setAttrValues({
                        ...attrValues,
                        [def.id]: e.target.checked
                          ? [...current, opt]
                          : current.filter((x) => x !== opt),
                      })
                    }}
                  />
                  {opt}
                </label>
              )
            })}
          </div>
        </fieldset>
      )
    }
    if (def.value_type === 'select') {
      return (
        <div key={def.id}>
          <label htmlFor={`attr-${def.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {attrLabel(def)} {def.required && <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>}
          </label>
          <select
            id={`attr-${def.id}`}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => setAttrValues({ ...attrValues, [def.id]: e.target.value })}
            className="input-field"
          >
            <option value="">--</option>
            {(def.options ?? []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      )
    }
    return (
      <div key={def.id}>
        <label htmlFor={`attr-${def.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {attrLabel(def)} {def.required && <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>}
        </label>
        <input
          id={`attr-${def.id}`}
          type={def.value_type === 'number' ? 'number' : 'text'}
          value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''}
          onChange={(e) => setAttrValues({ ...attrValues, [def.id]: e.target.value })}
          className="input-field"
        />
      </div>
    )
  }

  if (isEdit && !product) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-3xl">
        <LoadingState />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl">
      <Link
        to="/seller/products"
        className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-gray-900/[0.08] bg-white/70 px-3 py-1.5 text-sm font-medium text-gray-600 shadow-[inset_0_1px_0_#fff] backdrop-blur transition-colors hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-white/10 dark:bg-white/[0.05] dark:text-gray-300 dark:shadow-none dark:hover:text-white"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Retour à mes produits
      </Link>
      <DashboardHeader
        title={isEdit ? 'Modifier le produit' : 'Ajouter un produit'}
        description="Annonce gratuite, visible sur votre boutique."
      />

      {error && (
        <FormAlert tone="error" className="mb-4">
          {error}
        </FormAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-4 sm:p-6 space-y-5">
          <div>
            <label htmlFor="pf-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Titre de l&apos;annonce <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
            </label>
            <input
              id="pf-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field"
              placeholder="Ex: RTX 4070 Super + i7-14700K bundle"
              maxLength={200}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {"Catégorie"} <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
              </label>
              <select
                id="pf-category"
              value={form.category_id}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="input-field"
              >
                <option value="">{"Sélectionnez..."}</option>
                {allCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-brand" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Marque
              </label>
              <select
                id="pf-brand"
              value={form.brand_id}
                onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                className="input-field"
              >
                <option value="">--</option>
                {(brands ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                <option value="custom">Autre (personnalisé)</option>
              </select>
              {form.brand_id === 'custom' && (
                <input
                  type="text"
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  className="input-field mt-2"
                  placeholder="Nom de la marque"
                  aria-label="Nom de la marque"
                />
              )}
            </div>
            <div>
              <label htmlFor="pf-model" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {"Modèle"}
              </label>
              <input
                id="pf-model"
              value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="input-field"
                placeholder="RTX 4070 Gaming X Trio"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pf-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              id="pf-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={5}
              className="input-field resize-none"
              placeholder="Etat, accessoires inclus, garantie, livraison..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pf-price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Prix (FCFA) <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                type="number"
                min={1}
                id="pf-price"
              value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="input-field"
                placeholder="450000"
              />
            </div>
            <div>
              <label htmlFor="pf-condition" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {"État"}
              </label>
              <select
                id="pf-condition"
              value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
                className="input-field"
              >
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card p-4 sm:p-6">
          <h2 className="font-display font-semibold text-gray-900 dark:text-white mb-4">
            {"Caractéristiques"}
          </h2>
          {!categorySlug ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {"Choisissez une catégorie pour voir les champs spécifiques."}
            </p>
          ) : attributes && attributes.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {"Aucune caractéristique définie pour cette catégorie."}
            </p>
          ) : (
            <div className="space-y-4">{visibleAttributes.map(renderAttributeField)}</div>
          )}
        </div>

        <div className="card p-4 sm:p-6">
          <h2 className="font-display font-semibold text-gray-900 dark:text-white mb-1">Photos</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            {"Jusqu'à"} {MAX_IMAGES} images (JPG, PNG, WebP). La première image est la photo principale.
          </p>
          <ImageUploadZone
            existing={existingImages}
            files={imageFiles}
            maxImages={MAX_IMAGES}
            onFilesChange={setImageFiles}
            onDeleteExisting={handleDeleteExisting}
            onReorderExisting={handleReorderExisting}
            deletingIds={deletingIds}
            reordering={reordering}
          />
        </div>

        <div className="card p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <h2 className="font-display font-semibold text-gray-900 dark:text-white sm:col-span-2">Contact et localisation</h2>
          <div>
            <label htmlFor="pf-phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {"Téléphone"}
            </label>
            <input
              id="pf-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field"
              placeholder="+2250708091011"
            />
          </div>
          <div>
            <label htmlFor="pf-whatsapp" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              WhatsApp
            </label>
            <input
              id="pf-whatsapp"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="input-field"
              placeholder="+2250708091011"
            />
          </div>
          <div>
            <label htmlFor="pf-city" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Ville
            </label>
            <input
              id="pf-city"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input-field"
              placeholder="Abidjan"
            />
          </div>
          <div>
            <label htmlFor="pf-commune" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Commune
            </label>
            <input
              id="pf-commune"
              value={form.commune}
              onChange={(e) => setForm({ ...form, commune: e.target.value })}
              className="input-field"
              placeholder="Cocody"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3">
          <button type="submit" className="btn-primary px-8 inline-flex items-center gap-2 py-3 sm:py-2.5" disabled={submitMutation.isPending}>
            {submitMutation.isPending ? (
              <>
                <Loader2 size={16} aria-hidden="true" className="animate-spin" /> Publication…
              </>
            ) : (
              'Publier le produit'
            )}
          </button>
          <Link to="/seller/products" className="btn-secondary">
            Annuler
          </Link>
        </div>
      </form>
    </div>
  )
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, PlusCircle, Pencil, Trash2, Package } from 'lucide-react'
import { productService } from '@/services/productService'
import { getErrorMessage } from '@/services/api'
import { useToast } from '@/components/ui/Toast'
import { Dialog, DialogContent } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Badge, type BadgeProps } from '@/components/ui/Badge'
import { Price } from '@/components/ui/Price'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { LoadingState } from '@/components/ui/LoadingState'
import { EmptyState } from '@/components/ui/EmptyState'
import type { Product } from '@/types/product'

const STATUS_VARIANTS: Record<string, BadgeProps['variant']> = {
  AVAILABLE: 'success',
  SOLD: 'neutral',
  HIDDEN: 'neutral',
  PENDING_REVIEW: 'warning',
  REJECTED: 'danger',
}

export default function MyProductsPage() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['my-products'],
    queryFn: async () => (await productService.getMyProducts()).data,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => productService.deleteMyProduct(id),
    onSuccess: () => {
      toast.success('Produit supprimé.')
      setPendingDelete(null)
      queryClient.invalidateQueries({ queryKey: ['my-products'] })
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  const confirmDelete = () => {
    if (pendingDelete) deleteMutation.mutate(pendingDelete.id)
  }

  const products = data?.results ?? []

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <DashboardHeader
        title="Mes produits"
        description={data ? `${data.count} produit${data.count === 1 ? '' : 's'}` : undefined}
        actions={
          <Link to="/seller/products/new" className="btn-primary">
            <PlusCircle size={16} aria-hidden="true" />
            Ajouter un produit
          </Link>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Aucun produit pour le moment."
          description="Publiez votre première annonce, c'est gratuit."
          action={
            <Link to="/seller/products/new" className="btn-primary">
              <PlusCircle size={16} aria-hidden="true" />
              Ajouter un produit
            </Link>
          }
        />
      ) : (
        <ul role="list" className="space-y-3">
          {products.map((product) => (
            <li
              key={product.id}
              className="card p-3 sm:p-4 flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4"
            >
              {/* Image */}
              <div className="size-16 sm:size-20 flex-shrink-0 overflow-hidden rounded-xl bg-gray-900/[0.04] ring-1 ring-inset ring-gray-900/[0.06] dark:bg-white/[0.06] dark:ring-white/10 grid place-items-center">
                {product.image ? (
                  <img src={product.image} alt="" className="size-full object-cover" />
                ) : (
                  <Package size={24} aria-hidden="true" className="text-gray-400 dark:text-gray-500" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-semibold text-gray-900 dark:text-white truncate min-w-0 max-w-full">
                    {product.title}
                  </h2>
                  <Badge variant={STATUS_VARIANTS[product.status] ?? 'neutral'}>
                    {product.status_display}
                  </Badge>
                  {/* A warning, never a rewrite: the words have to be the
                      seller's own. */}
                  {product.description_quality?.is_thin && (
                    <Link
                      to={`/seller/products/${product.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-500/25 transition-colors hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300"
                      title={`Description de ${product.description_quality.words} mots. Les annonces détaillées (${product.description_quality.minimum_words} mots ou plus) sont mieux référencées et reçoivent plus de contacts.`}
                    >
                      <AlertTriangle size={12} aria-hidden="true" />
                      Description trop courte
                    </Link>
                  )}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-x-3 gap-y-1 flex-wrap">
                  <Price value={product.price} className="font-semibold tabular-nums text-primary-700 dark:text-primary-300" />
                  <span>{product.condition_display}</span>
                  {product.brand_name && <span>{product.brand_name}</span>}
                </div>
              </div>

              {/* Actions: full-width row under the product on phones */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Link
                  to={`/seller/products/${product.id}/edit`}
                  aria-label={`Modifier ${product.title}`}
                  className="btn-secondary py-2 text-sm flex-1 sm:flex-none"
                >
                  <Pencil size={14} aria-hidden="true" /> Modifier
                </Link>
                <button
                  type="button"
                  onClick={() => setPendingDelete(product)}
                  aria-label={`Supprimer ${product.title}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-400/25 dark:text-red-300 dark:hover:bg-red-400/10 sm:flex-none sm:border-transparent"
                >
                  <Trash2 size={15} aria-hidden="true" /> Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Confirmation de suppression */}
      <Dialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <DialogContent
          title="Supprimer le produit"
          description={`« ${pendingDelete?.title ?? ''} » sera retiré de la vente. Cette action est irréversible.`}
        >
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3 mt-6">
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Annuler
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              <Trash2 size={15} /> Supprimer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

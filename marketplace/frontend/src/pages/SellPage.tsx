import { Link } from 'react-router-dom'
import { PageHero } from '@/components/ui/PageHero'
import { SELLER_PERKS } from '@/components/home/sellerPerks'
import { routes } from '@/lib/routes'
import { useAuth } from '@/hooks/useAuth'
import { useSEO } from '@/hooks/useSEO'

/**
 * /vendre-sur-pc-paradis — the landing page for the selling-side keywords
 * (docs/seo/keyword-map.md §3). "Vendre" in the header used to point straight
 * at /auth/register, so there was no page for those searches to land on.
 *
 * Every claim here comes from SELLER_PERKS, which the codebase already holds
 * to "no claim the platform cannot back". Nothing about delivery or payment:
 * the platform handles neither.
 */
const STEPS = [
  {
    title: 'Créez votre espace vendeur',
    text: "L'inscription est gratuite et votre compte est actif immédiatement.",
  },
  {
    title: 'Publiez votre annonce',
    text: 'Décrivez le matériel, ajoutez vos photos, fixez votre prix en FCFA et indiquez votre ville.',
  },
  {
    title: 'Recevez les acheteurs',
    text: 'Ils vous appellent ou vous écrivent sur WhatsApp depuis votre annonce. Vous concluez en direct.',
  },
]

export default function SellPage() {
  const { seller } = useAuth()

  useSEO({
    title: 'Vendre son matériel PC à Abidjan — PC Paradis',
    description:
      'Publiez vos annonces de matériel PC et gaming gratuitement, sans commission. ' +
      'Vous gardez 100 % du prix de vente et traitez directement avec l’acheteur.',
    canonical: routes.sell,
  })

  return (
    <>
      <PageHero
        eyebrow="Vendeurs"
        title="Vendez votre matériel, gardez 100 % du prix"
        description="Créez votre espace vendeur et publiez vos annonces gratuitement. Les acheteurs vous appellent ou vous écrivent directement sur WhatsApp."
        aside={
          <div className="flex flex-wrap gap-3">
            {seller ? (
              <>
                <Link to="/seller/products/new" className="btn-primary px-6">
                  Publier une annonce
                </Link>
                <Link to="/seller" className="btn-secondary px-6">
                  Mon espace vendeur
                </Link>
              </>
            ) : (
              <>
                <Link to="/auth/register" className="btn-primary px-6">
                  Créer mon espace vendeur
                </Link>
                <Link to="/auth/login" className="btn-secondary px-6">
                  J’ai déjà un compte
                </Link>
              </>
            )}
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14 sm:space-y-20">
        <section aria-labelledby="perks">
          <h2 id="perks" className="font-display text-2xl font-bold text-gray-900 dark:text-white">
            Ce que vous obtenez
          </h2>
          <ul role="list" className="mt-6 grid gap-4 sm:grid-cols-3">
            {SELLER_PERKS.map((perk) => (
              <li key={perk.title} className="card p-5">
                <perk.icon size={22} aria-hidden="true" className="text-primary-600 dark:text-primary-300" />
                <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">{perk.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {perk.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="steps">
          <h2 id="steps" className="font-display text-2xl font-bold text-gray-900 dark:text-white">
            Comment ça marche
          </h2>
          <ol role="list" className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="card p-5">
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white"
                >
                  {i + 1}
                </span>
                <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-gray-600 dark:text-gray-400">
            Ni panier ni paiement en ligne : vous traitez directement avec l’acheteur et
            fixez le prix ensemble. Les annonces sont examinées par l’équipe de modération,
            et les acheteurs peuvent signaler celles qui paraissent suspectes.
          </p>
        </section>

        <section aria-labelledby="browse">
          <h2 id="browse" className="font-display text-2xl font-bold text-gray-900 dark:text-white">
            Voir le marché
          </h2>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={routes.catalogue} className="btn-secondary px-6">
              Toutes les annonces
            </Link>
            <Link to={routes.sellers} className="btn-secondary px-6">
              Les boutiques
            </Link>
            <Link to={routes.categories} className="btn-secondary px-6">
              Les catégories
            </Link>
          </div>
        </section>
      </div>
    </>
  )
}

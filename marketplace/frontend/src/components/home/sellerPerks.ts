import { BadgePercent, ChartColumn, Store } from 'lucide-react'

// What a seller gets, shown on the homepage and beside the sign-in forms.
// Keep every line true of the product: no claim the platform cannot back.
export const SELLER_PERKS = [
  {
    icon: BadgePercent,
    title: 'Publication gratuite',
    text: 'Ni abonnement ni commission : vous gardez 100 % du prix de vente.',
  },
  {
    icon: Store,
    title: 'Votre boutique en ligne',
    text: 'Une vitrine à votre nom qui regroupe toutes vos annonces.',
  },
  {
    icon: ChartColumn,
    title: 'Vues et contacts suivis',
    text: 'Mesurez l’intérêt suscité par chaque annonce depuis votre espace.',
  },
]

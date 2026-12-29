import type { BookId, Kind } from "./types.ts"

export const BOOKS: Record<
  BookId,
  {
    label: string
    blurb: string
    sampleNote: string
    in: string[]
    out: string[]
  }
> = {
  foyer: {
    label: "Foyer",
    blurb: "Comptes du foyer.",
    sampleNote: "Exemple, pas votre comptabilité. Foyer Léman, novembre et décembre 2026.",
    in: ["Salaire", "Activité", "Aides", "Autres entrées"],
    out: [
      "Logement",
      "Alimentation",
      "Transport",
      "Santé",
      "Abonnements",
      "Loisirs",
      "Impôts",
      "Épargne",
      "Autres sorties",
    ],
  },
  atelier: {
    label: "Entreprise",
    blurb: "Comptes de la petite entreprise.",
    sampleNote:
      "Exemple, pas votre comptabilité. Menuiserie Clarin, novembre et décembre 2026.",
    in: ["Prestations", "Ventes", "Aides", "Autres entrées"],
    out: [
      "Loyer",
      "Salaires",
      "Matières",
      "Outils",
      "Marketing",
      "Assurances",
      "Charges sociales",
      "Impôts",
      "Autres sorties",
    ],
  },
}

export const DISCRETIONARY: Record<BookId, string[]> = {
  foyer: ["Alimentation", "Transport", "Abonnements", "Loisirs", "Autres sorties"],
  atelier: ["Matières", "Outils", "Marketing", "Autres sorties"],
}

export const EXPECTED_CATEGORIES = new Set([
  "Logement",
  "Loyer",
  "Salaires",
  "Assurances",
  "Charges sociales",
])

const WITH_ARTICLE: Record<string, string> = {
  Alimentation: "l'alimentation",
  Transport: "le transport",
  Abonnements: "les abonnements",
  Loisirs: "les loisirs",
  "Autres sorties": "les autres sorties",
  "Autres entrées": "les autres entrées",
  Matières: "les matières",
  Outils: "les outils",
  Marketing: "le marketing",
  Épargne: "l'épargne",
  Réserve: "la réserve",
  Logement: "le logement",
  Loyer: "le loyer",
  Salaires: "les salaires",
  Santé: "la santé",
  Impôts: "les impôts",
  Assurances: "les assurances",
  "Charges sociales": "les charges sociales",
  Salaire: "le salaire",
  Activité: "l'activité",
  Prestations: "les prestations",
  Ventes: "les ventes",
}

export function withArticle(category: string): string {
  return WITH_ARTICLE[category] ?? category.toLowerCase()
}

export function categoriesFor(book: BookId, kind: Kind): string[] {
  return BOOKS[book][kind]
}

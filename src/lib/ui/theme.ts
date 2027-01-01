export type ThemeId = "papier" | "vif" | "ocean" | "nuit"

export const THEMES: {
  id: ThemeId
  label: string
  blurb: string
}[] = [
  { id: "papier", label: "Papier", blurb: "Beige classique, discret" },
  { id: "vif", label: "Vif", blurb: "Couleurs plus marquées" },
  { id: "ocean", label: "Océan", blurb: "Bleus et verts" },
  { id: "nuit", label: "Nuit", blurb: "Fond sombre" },
]

export type BookMode = "foyer" | "atelier" | "both"

export const BOOK_MODES: {
  id: BookMode
  label: string
  description: string
}[] = [
  {
    id: "foyer",
    label: "Foyer seulement",
    description: "Comptes personnels et ménage",
  },
  {
    id: "atelier",
    label: "Entreprise seulement",
    description: "Petite structure / activité",
  },
  {
    id: "both",
    label: "Les deux livres",
    description: "Basculer entre Foyer et Entreprise",
  },
]

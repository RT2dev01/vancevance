# Tenue — feuille de route produit

## État actuel (fondation réelle)

Tenue n'est **pas** une coquille vide. Fonctionnel aujourd'hui :

- Deux livres (Foyer / Entreprise)
- Écritures, filtres, modification, totaux
- Lecture comparative mois / mois précédent + propositions
- Graphiques, budgets, dépassements, ordres permanents
- Export PDF / CSV / Excel XML + mailto
- Résumé IA (API serveur + fallback local)
- Sauvegarde / restauration JSON (navigateur)

Données : **localStorage** uniquement. Pas de multi-appareils tant que comptes + base ne sont pas activés.

## Phase 1 — solide en local (fait / en cours)

- [x] Coeur métier (mouvements, lecture, budgets, récurrences)
- [x] Export décompte
- [x] API résumé IA
- [x] Backup JSON import/export
- [ ] Domaine public + déploiement Vercel stable (**intervention humaine**)
- [ ] Clé `XAI_API_KEY` sur Vercel pour le résumé IA en prod (**intervention humaine**)

## Phase 2 — comptes & sync (nécessite ton OK)

Activer auth + base (Better Auth / Neon déjà prévus dans le template) :

- Comptes Google / X / e-mail
- Livres liés à `user_id`
- Migration des données localStorage → compte

**Intervention humaine :** valider l'activation auth, accepter le coût Neon / quotas, tester la connexion.

## Phase 3 — monétisation

- Landing + pricing
- Plan gratuit (1 livre, export) / payant (IA, multi-appareils, multi-livres)
- Stripe ou équivalent (**clés + compte pro — humain**)
- Conditions d'utilisation + politique de confidentialité (**humain / juriste**)

## Phase 4 — e-mail réel (optionnel)

- Resend / Postmark pour envoyer le décompte en pièce jointe
- **API key + domaine d'envoi vérifié — humain**

## Positionnement proposé

> Tenue des comptes pour foyer et petite entreprise en Suisse / francophonie.
> Simple, locale d'abord, lecture claire, pas de banque branchée.

Concurrents : Excel, YNAB, Buxfer, apps bancaires. Différenciation : double livre foyer/entreprise, propositions de lecture, CHF, local-first.

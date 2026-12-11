# Brancher les comptes de Quest (Supabase) : environ 10 minutes

Supabase est gratuit pour démarrer : jusqu'à 50 000 joueurs actifs par mois et 500 Mo de base de données. Un projet gratuit se met en pause après 7 jours sans activité ; dans ce cas, ouvre le tableau de bord et clique sur « Restore ».

1. **Créer le compte** : va sur https://supabase.com, clique sur « Start your project » et connecte-toi avec GitHub (le même compte que pour l'app) ou avec ton e-mail.
2. **Créer le projet** : clique sur « New project ».
   - Nom : `quest`
   - Mot de passe de la base : clique sur « Generate » et **garde-le** (gestionnaire de mots de passe). Ne me l'envoie pas, l'app n'en a pas besoin.
   - Région : **Central EU (Frankfurt)**. C'est obligatoire pour le RGPD.
   - Offre : Free.
3. **Installer la base** : menu de gauche « SQL Editor », puis « New query ». Colle tout le contenu de `serveur/supabase.sql` et clique sur « Run ». Le message attendu est « Success. No rows returned ». Le script peut être relancé sans danger.
4. **Connexion sans e-mail de confirmation** : menu « Authentication », puis « Sign In / Providers », puis « Email ». Laisse Email activé et **désactive « Confirm email »**, puis enregistre. L'envoi d'e-mails gratuit de Supabase est limité à 2 par heure : il ne suffit pas pour des inscriptions.
5. **M'envoyer deux valeurs** : menu « Project Settings », puis « API » (ou « API Keys »).
   - **Project URL** (du type `https://abcd1234.supabase.co`)
   - la clé **anon / publishable** (une longue chaîne). Elle est publique par conception.
   - ⚠️ N'envoie **jamais** la clé « service_role » ni la « secret key ».
   Je les mets dans `config.js` et je remets l'app en ligne. Les comptes s'ouvrent alors tout de suite.
6. **Adresse de contact** pour la page de confidentialité (obligatoire pour le RGPD) : donne-moi l'e-mail à afficher.

Pas encore fait : le « mot de passe oublié ». Il faut un service d'envoi d'e-mails (par exemple Resend, gratuit jusqu'à 3 000 e-mails par mois), à brancher plus tard dans « Authentication › Emails › SMTP ».

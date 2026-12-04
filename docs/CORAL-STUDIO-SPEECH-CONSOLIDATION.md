# Coral : parcours privé des sept narrations

Le bouton unique **Préparer le MP3** lance exactement le circuit de rédaction
existant, pas une synthèse. Le texte privé, sa recette canonique, les sept
visas, la revue culinaire, le visa final et les droits Coral déterminent la
demande et son empreinte. Aucun visa ni MP3 historique n’est remplacé.

Le pont récupéré de #248 adresse le **gateway privé existant**, dont le code
accepte un moteur Speech injecté explicitement. Le processus normal n’en
instancie aucun, même si d’anciens paramètres d’exploitation sont présents.
Le panneau réel reste masqué en l’absence du paramétrage privé qualifié et de
l’autorisation de livraison explicite. Une installation partielle des modules
n’active rien. Aucune nouvelle infrastructure, activation ni configuration
opérateur n’est incluse.

Exécution sous préconditions : la trace immuable de l’accord de préécoute
précède toute soumission, sans relance automatique en cas d’accusé incertain.
L’enregistrement WAV de l’introduction, avec son empreinte, est séparé du
reste. Le worker réclame à nouveau l’autorité du Studio avec cette empreinte
avant de poursuivre, même si son endpoint privé reçoit une commande de reprise.
Chaque fragment est lié au texte visé et aux droits courants ; l’essai marque
durablement une tentative avant un éventuel appel fournisseur. Le MP3 privé
complet porte sept repères vérifiés. Son empreinte exacte et l’attestation de
l’écoute intégrale sont nécessaires au visa audio ; ni génération ni visa ne
publient un fichier.

Le contrat historique fixe `max_spend_microusd=1000000` et le worker réserve
0,75 USD dans son registre **interne**. Ni cette réservation ni le champ
contractuel ne constituent un plafond OpenAI vérifié ou un accord de dépense
réel. La pérennité de `gpt-4o-mini-tts` après son arrêt annoncé le 6 janvier
2027 ne peut pas être supposée. Le pont historique stoppe les nouvelles
demandes et reprises à cette date. Aucun remplacement n’est activé. Le
contrat inerte Realtime est distinct et ne prouve ni équivalence de la voix
Coral ni fidélité de la diction. Une comparaison humaine, sur un court passage
avec l’audio historique, reste nécessaire avant tout accord de synthèse complète.

## Recette gratuite

PHP réel et navigateur local pilotent le véritable Studio et le gateway local ;
le producteur injecté fabrique du PCM silencieux et n’émet aucun appel
fournisseur. Le test vérifie l’accès authentifié, la révision, le CSRF, la
soumission unique, le refus de reprise sans autorité Studio, l’empreinte de
préécoute, les sept fragments, la lecture MP3 par plage, le visa et la
révocation des droits. Un test indépendant vérifie l’accusé incertain sans
relance ni bascule vers le moteur éditorial.

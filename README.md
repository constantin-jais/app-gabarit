# bonjour

Une application, six cibles : web, Linux, Windows, macOS, Android, iPhone. Un
écran, une action qui appelle le cœur.

```
core/        Rust : tout traitement de contenu, compilé en WebAssembly
ui/          TypeScript : l'écran, le manifeste et le cache hors ligne
src-tauri/   coquille Tauri 2 : affiche dist/, aucune commande, aucune permission
```

Les six cibles exécutent le même `dist/`. Un besoin natif (fichiers,
notifications) s'ajoute par une commande Tauri qui appelle `core`, avec la
permission correspondante.

## Commandes

```sh
bun install --frozen-lockfile
bun run setup                          # wasm-bindgen, dans .tools/
bun x playwright install chromium
bun run check                          # construction web, format, lint, types, essais du cœur
bun run test:web
bun run build:linux                    # deb et rpm dans target/release/bundle/
```

Linux demande les fichiers de développement de WebKitGTK 4.1 et librsvg
([prérequis Tauri](https://v2.tauri.app/start/prerequisites/)). L'essai de bureau
demande en plus `tauri-driver` et `WebKitWebDriver` : voir le job `linux` de
`.github/workflows/ci.yml`.

## Cibles

`ci.yml` tourne à chaque changement (web, Linux). `platforms.yml` tourne sur
demande et sur une étiquette `v*` (les quatre autres).

| Cible | Construit en CI | Essais lancés | Signé | Distribuable à un tiers | Qualifié sur matériel réel | Gabarit essayé chez GitHub |
| --- | --- | --- | --- | --- | --- | --- |
| Web | oui : site statique installable | cœur ; action, installabilité et hors ligne dans Chromium | sans objet (HTTPS de l'hébergeur) | oui : copier `dist/` sur un hébergement HTTPS | non | `ci` 53113552838 |
| Linux | oui : deb, rpm (x86_64) | paquet deb installé, action par WebDriver ; rpm non essayé | non | oui : remettre le fichier. Ni dépôt de paquets ni signature GPG | non | `ci` 53113552838 |
| Windows | oui : installateur NSIS (x86_64) | cœur ; installation silencieuse, action par le port de débogage de WebView2 | non | avec avertissement SmartScreen ; bloqué par Smart App Control. Manque : certificat de signature de code | non | `platforms` 53113557788 |
| macOS | oui : app, dmg (arm64) | cœur ; lancement seul (15 s) | ad hoc, sans identité | non : Gatekeeper bloque. Manque : compte Apple Developer, certificat « Developer ID Application », notarisation | non | `platforms` 53113557788 |
| Android | oui : APK de débogage (arm64, x86_64) | action sur émulateur (API 35) | clé de débogage, jetable | pour essai seulement. Manque : clé de signature, puis hébergement de l'APK ou Play Store | non | `platforms` 53113557788 |
| iPhone | oui : application pour simulateur (arm64) | lancement seul (15 s) sur simulateur | non | non. Manque : compte Apple Developer, certificat, profil de provisionnement, App Store ou TestFlight | non | `platforms` 53113557788 |

La dernière colonne renvoie aux passages du 2027-01-01 sur le dépôt d'essai
`constantin-jais/app-gabarit` (commit `e3d3f91`), pas à ceux de cette
application. Aucune cible n'est qualifiée sur matériel réel.

Sous Windows, le job ouvre le port de débogage de WebView2 par une stratégie
machine, jetée avec l'exécuteur : ne pas la poser sur un poste. `tauri-driver`
et `msedgedriver` ne sont pas utilisés.

Une cible reste « non qualifiée » tant qu'elle n'a pas été essayée sur un
appareil réel. Aucun émulateur ni exécuteur hébergé ne change cette case.

## Signer et distribuer

Aucun secret n'est dans ce dépôt ni attendu par ses workflows. Les montants sont
ceux lus le 2026-12-31 chez chaque fournisseur.

- **Web** : rien à signer. L'installation et le cache hors ligne demandent HTTPS.
- **Linux** : rien d'obligatoire
  ([signature Linux](https://v2.tauri.app/distribute/sign/linux/)). Le paquet
  dépend de WebKitGTK 4.1 et de GTK 3.
- **Windows** : un certificat de signature de code, 150 à 300 USD par an pour un
  certificat OV selon
  [Microsoft](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options).
  Son service Artifact Signing (environ 9,99 USD par mois) n'accepte les
  particuliers qu'aux États-Unis et au Canada. Même signé, un fichier neuf peut
  déclencher SmartScreen. Microsoft Store : l'installateur EXE doit déjà être
  signé ; seul un paquet MSIX, que Tauri ne produit pas, est signé par le Store.
- **macOS** : Apple Developer Program, 99 USD par an, certificat « Developer ID
  Application » (hors Store) puis notarisation ; le Store demande « Apple
  Distribution »
  ([signature macOS](https://v2.tauri.app/distribute/sign/macos/)). Secrets en
  CI : `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, et une clé d'API
  App Store Connect.
- **iPhone** : même compte, certificat « Apple Distribution », profil de
  provisionnement, TestFlight ou App Store
  ([signature iOS](https://v2.tauri.app/distribute/sign/ios/)). Secrets :
  `IOS_CERTIFICATE`, `IOS_CERTIFICATE_PASSWORD`, `IOS_MOBILE_PROVISION`.
- **Android** : Android refuse d'installer un APK non signé. Pour distribuer :
  une clé gardée hors du dépôt
  ([signature Android](https://v2.tauri.app/distribute/sign/android/)) ; la
  perdre empêche les mises à jour. Sa configuration va dans
  `src-tauri/gen/android/`, que la CI régénère : il faudra suivre ce dossier
  dans git. Play Store : 25 USD une fois, et pour un compte personnel créé après
  le 2023-11-13, un test fermé de 12 personnes pendant 14 jours. Hors Store :
  Google étend en 2027 à tous les appareils certifiés la
  [vérification du développeur](https://developer.android.com/developer-verification)
  (un compte à diffusion limitée, 50 appareils, est sans frais).

L'identifiant (`eu.exemple.bonjour`) est à fixer avant toute publication : les
magasins ne permettent pas de le changer ensuite.

## Coût des exécuteurs GitHub

Un dépôt public utilise les exécuteurs standard sans frais. Un dépôt privé
consomme les montants inclus dans le plan (12 USD par mois en plan gratuit), par
minute entamée de chaque job
([tarifs](https://docs.github.com/en/billing/reference/actions-runner-pricing)) :

| Job | Exécuteur | USD par minute | Plafond (`timeout-minutes`) |
| --- | --- | --- | --- |
| `web` | Linux 2 cœurs | 0,006 | 20 |
| `linux` | Linux 2 cœurs | 0,006 | 30 |
| `android` | Linux 2 cœurs | 0,006 | 45 |
| `windows` | Windows 2 cœurs | 0,010 | 45 |
| `macos` | macOS | 0,062 | 45 |
| `ios` | macOS | 0,062 | 45 |

La durée réelle des jobs se lit dans leurs passages (`gh run view <numéro>`).

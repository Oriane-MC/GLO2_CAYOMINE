# GLO2_CAYOMINE

## Description
**CAYOMINE** est un outil en ligne de commande (CLI) développé pour **RegistreTPE** afin d'assurer un pont d'échange bidirectionnel entre le format standard des carnets de contacts (**vCard**, RFC 6350 / RFC 6868) et le format textuel propriétaire **BaseProspect**, sans obliger les commerciaux à modifier leurs usages sur smartphone.

L'application permet notamment d'importer des fiches vCard vers BaseProspect (EF01), d'exporter des contacts filtrés par domaine vers le format vCard sans perte d'information (EF02), d'identifier et de résoudre les doublons à la discrétion du responsable (EF03), de générer une vue d'ensemble par secteur (EF04) et de reconstituer la chronologie des contacts d'après les remarques (EF05).

Principes de fonctionnement :
- **Outil sans état (stateless, ENF03) :** aucune base de données ni historique conservé entre deux exécutions ; à entrées et choix identiques, les résultats sont identiques.
- **Intégrité des fichiers sources (ENF04) :** les fichiers d'entrée ne sont jamais modifiés ni écrasés, et l'écriture des fichiers de sortie est sécurisée.
- **Validation stricte et traçabilité (ENF05 / ENF06) :** vérification de la grammaire ABNF et signalement précis des erreurs avec le fichier et le numéro de ligne concernés.
- **Séparation traitement / interface (ENF07) :** architecture modulaire dissociant le cœur métier de l'interface en ligne de commande afin de faciliter la future intégration dans le portail web de RegistreTPE.

## Authors
- Oriane MAINGUY CHANCOGNE — Parsing BaseProspect & vCard (`ical.js`), validation ABNF et normalisation des numéros de téléphone
- Younes AOURAGH — Cœur métier, logique applicative (gestion des doublons, statistiques / chronologie)
- Inès EKWESSA NGWA — Interface en ligne de commande (CLI Caporal) et visualisation (Vega-Lite)

## Licence
Ce projet est distribué sous licence **MIT**.

## Main Dependencies
### Technical Environment
- **Langage et runtime :** JavaScript / Node.js v26.13.0
- **Système d'exploitation :** Multiplateforme (Linux, macOS, Windows) via un terminal compatible Node.js
- **Gestionnaire de paquets :** npm

### Needed Modules and Libraries
- `ical.js` (`^2.2.1`) : lecture, analyse et génération des fiches vCard (`.vcf`)
- Modules natifs Node.js (`fs`, `readline`) : lecture/écriture de fichiers et interactions en ligne de commande
- Vega / Vega-Lite (`v6`, chargé via CDN dans le fichier HTML généré) : affichage du graphique de répartition des prospects par domaine

## Installation
1. Cloner le dépôt :
   ```bash
   git clone https://github.com/Oriane-MC/GLO2_CAYOMINE.git
   ```
2. Se placer dans le répertoire du projet et installer les dépendances :
   ```bash
   cd GLO2_CAYOMINE
   npm install
   ```
   *(Aucune étape de compilation n'est requise : le projet s'exécute directement avec Node.js.)*


## Execution & Use
### Execution
Toutes les commandes s'exécutent à la racine du dépôt via `cli.js` :

```bash
node cli.js --help
```

### Use
Commandes principales disponibles :

- **Afficher l'aide (`--help`) :** 
```bash
node cli.js --help
node cli.js <commande> --help
```
Affiche la liste des commandes ou la notice détaillée d'une commande spécifique.

- **Importer un fichier vCard vers BaseProspect (`import-vcard`) :** 
```bash
node cli.js import-vcard [--base base.txt] contacts.vcf [autres.vcf ...] sortie.txt
```
Lit un ou plusieurs fichiers `.vcf` (et optionnellement un fichier BaseProspect existant via `--base`), normalise les numéros de téléphone français (`0XXXXXXXXX`), demande interactivement les domaines manquants, détecte/fusionne les doublons après arbitrage des conflits et écrit le résultat dans un nouveau fichier BaseProspect conforme à l'ABNF.

- **Exporter vers vCard (`export-vcard`) :**
```bash
node cli.js export-vcard fichier.txt contacts.vcf [--domaines "Domaine A,Domaine B"]
```
Exporte les prospects d'un fichier BaseProspect vers un fichier `.vcf` (tous les domaines par défaut, ou filtrés sur une liste de domaines séparés par des virgules).

- **Dédoublonner un fichier BaseProspect (`doublons`) :**
```bash
node cli.js doublons fichier.txt sortie.txt
```
Analyse un fichier BaseProspect, repère les doublons, demande l'arbitrage interactif des champs en conflit, fusionne les fiches et produit un nouveau fichier BaseProspect sans doublons.

- **Statistiques et graphique par secteur (`stats`) :** 
```bash
node cli.js stats fichier.txt [--domaines "Domaine A,Domaine B"] [--sortie graphique.html]
```
Affiche dans le terminal le nombre de prospects par domaine (tous les domaines par défaut ou une sélection) ainsi que le total, et génère un graphique en barres interactif Vega-Lite (`statistiques.html` par défaut).

- **Chronologie des remarques (`chronologie`) :**
```bash
node cli.js chronologie fichier.txt [asc|desc] [--domaines "Domaine A,Domaine B"] [--prospect texte]
```
Extrait les remarques datées des prospects (filtrables par domaine et/ou par nom, prénom ou entreprise) et les affiche triées du plus ancien au plus récent (`asc`, par défaut) ou du plus récent au plus ancien (`desc`).

### Use
- `cli.js` : point d'entrée de l'application en ligne de commande
- `prospect.js` : définition de l'objet métier `Prospect`
- `baseProspectParser.js` & `baseProspectExporter.js` : lecture (validation ABNF) et écriture au format BaseProspect
- `vCardParser.js` & `vCardExporter.js` : lecture et écriture au format vCard (`.vcf`) via `ical.js`
- `phoneNormalizer.js` : normalisation des numéros de téléphone français
- `prospectManager.js` : détection des doublons, détection des conflits, fusion et tri chronologique par date de remarque
- `données_references/` : jeux de données de référence fournis pour le projet
- `tests/` : fichiers et scénarios de test

### Supplementary Documentation
- **Jeux de données de référence** : dossier `données_references/` à la racine du dépôt
- **Tests** : dossier `tests/` à la racine du dépôt

## Contact
Pour toute question relative au projet **CAYOMINE** :
- **Oriane MAINGUY CHANCOGNE** : `oriane.mainguy_chancogne@utt.fr`
- **Younes AOURAGH** : `younes.aouragh@utt.fr`
- **Inès EKWESSA NGWA** : `ines.ekwessa_ngwa@utt.fr`
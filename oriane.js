/* Mémo - Ce que je dois faire :

1. Rôle global (Entrées / Sorties & formats)
   - Gérer la lecture / parsing des formats d'entrée et la mise en forme des données (BaseProspect, vCard 
        via ical.js, normalisation des numéros de téléphone).
   - Collaborer avec Younes (cœur métier / logique) et Inès (CLI Caporal / interface / Vega-Lite).

2. Grammaire ABNF BaseProspect & validation (ENF05 / ENF06)
   - Respecter strictement la grammaire ABNF BaseProspect (blocs domaine, fin "END", 
        ordre imposé des champs d'un prospect, formats attendus).
   - Signaler précisément les erreurs de syntaxe avec le fichier et le numéro de ligne en cause, 
        sans s'arrêter à la première erreur afin de lister toutes les erreurs du fichier.
   - Distinguer les erreurs de syntaxe bloquantes (aucun fichier de sortie produit) des anomalies 
        de sens / avertissements (ex. date impossible comme 31/02/25).

3. vCard avec ical.js & normalisation des téléphones
   - Intégrer la librairie ical.js pour le traitement / génération vCard.
   - Normaliser les numéros de téléphone selon les règles attendues par le projet.

4. Bonnes pratiques techniques (inspirées du TP8 & ENF07)
   - Découper par ligne / token en conservant le numéro de ligne (contrairement à un simple .shift() 
        qui perd l'info).
   - Structurer le parseur de façon modulaire (une fonction/méthode par règle ou non-terminal de l'ABNF, 
        comme un parseur récursif descendant).
   - Retourner des objets/résultats structurés (données, erreurs, avertissements) plutôt que d'afficher 
        directement avec console.log() ou de quitter avec process.exit() dans le parseur.
   - Tester avec Node.js et vérifier la non-régression / absence d'erreur avant d'enchaîner les traitements.
*/

//objet prospect issu d'un fichier et utilisable maintenant
const Prospect = function(domaine, nom, prenom, entreprise, fonction, email, tel1, tel2, remarque) {
	this.domaine = domaine;
	this.nom = nom;
	this.prenom = prenom;
	this.entreprise = entreprise;
	this.fonction = fonction;
	this.email = email;
	this.tel1 = tel1;
	this.tel2 = tel2 || "";
	this.remarque = remarque || "";
};

module.exports = Prospect;
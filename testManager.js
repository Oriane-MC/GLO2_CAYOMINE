const Prospect = require ('./prospect.js'); // on importe la classe Prospect depuis le fichier oriane.js
const { sontDoublons, analyserDoublons, detecterConflits } = require ('./prospectManager.js'); // on fait de meme pour les fonctions sontDoublons et analyserDoublons

const alberti = new Prospect( // on definit un objet prospect avec les informations de la fiche prospect d'Alexandre Alberti
    "Boissons et fontaine à eau",
    "Alberti",
    "Alexandre",
    "Clear Water",
    "",
    "albertia@clearwater.fr",
    "0998099877"
);


const smith = new Prospect( // on fait de meme pour la fiche prospect de Dan Smith
    "Boissons et fontaine",
    "Smith",
    "Dan",
    "Sodexim",
    "",
    "smithd@centre.fr",
    "0612001133"
);


const doublonParEmail = new Prospect( // on definit un objet prospect qui est un doublon de la fiche prospect d'Alexandre Alberti, car il a le meme email
    "Boissons et fontaine à eau",
    "Autre",
    "Nom",
    "AutreBoite",
    "",
    "ALBERTIA@clearwater.fr", // meme email mais en en majuscule
    "0102030405"
  );




/* ENLEVER LES COMMENTAIRES POUR TESTER LA FONCTION SONTDOUBLONS
console.log("Fiches identiques :" , sontDoublons(alberti,smith));

console.log("Doublon par email :" , sontDoublons(alberti,doublonParEmail));
*/

const doublonParTel = new Prospect(
    "Boissons et fontaine à eau",
    "Autre",
    "Nom",
    "AutreBoite",
    "",
    "++330102030405"
  );

const doublonNomPrenomEntreprise = new Prospect(
  "Boissons et fontaine à eau",
  "Smith",
  "Dan",
  "Sodexim",
  "technicien",
  "samilton@centre.fr",
  "++440733338291"
);



/*ENLEVER LES COMMENTAIRES POUR TESTER LA FONCTION ANALYSERDOUBLONS

const listeProspects = [alberti, smith, doublonNomPrenomEntreprise]; // notre tableau de fiches propspect

const resultats = analyserDoublons(listeProspects); // on appelle la fonction analyserDoublons avec notre tableau de fiches prospects

console.log("Fiches uniques :", resultats.uniques); // on affiche les fiches uniques
console.log("Fiches doublons :", resultats.doublons); // on affiche les fiches doublons

*/



/* ENLEVER LES COMMENTAIRES POUR TESTER LA FONCTION DETECTERCONFLITS

const groupe1 = [smith, doublonNomPrenomEntreprise];

const resultats = detecterConflits(groupe1);

console.log("les champs problématiques sont :",resultats);



const p7 = new Prospect("Santé", "Bernard", "Luc", "Sanofi", "Chercheur", "luc@sanofi.fr", "06 55 44 33 22", "", "");
const p8 = new Prospect("Santé", "Bernard", "Luc", "  Sanofi  ", "Chercheur", "luc@sanofi.fr", "06 55 44 33 22", "", "");
const p9 = new Prospect("Santé", "Bernard", "Luc", "Sanofi", "Directeur R&D", "luc@sanofi.fr", "06 55 44 33 22", "", "");

const groupe2 = [p7,p8,p9];

console.log("Attendu: uniquement fonction en conflit  :", detecterConflits(groupe2));

*/
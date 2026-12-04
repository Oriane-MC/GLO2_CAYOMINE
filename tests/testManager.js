const Prospect = require ('../prospect.js'); // on importe la classe Prospect depuis le fichier oriane.js
const { sontDoublons, analyserDoublons, detecterConflits, fusionnerGroupe, fusionnerDoublons, creerDateValide, extraireDateRemarque, trierParDateRemarque, extraireChronologieNotes} = require('../prospectManager.js');
const  normalizePhone  = require('../phoneNormalizer.js');
const assert = require('assert');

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


/* ENLEVER LES COMMENTAIRES POUR TESTER LA FONCTION ANALYSERDOUBLONS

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


/*
// Les deux fiches ont des valeurs différentes sur 'entreprise', 'fonction' et  'remarque' .
const p2A = new Prospect("Conseil", "Bernard", "Luc", "Capgemini", "Consultant Junior", "l.bernard@mail.fr", "0611223344", "", "Contact LinkedIn");
const p2B = new Prospect("Conseil", "Bernard", "Luc", "Sopra Steria", "Chef de Projet", "l.bernard@mail.fr", "", "", "Contact Instagram");

// L'utilisateur a tranché dans la CLI en faveur de Sopra Steria et Chef de Projet
const arbitragesCas2 = {
    entreprise: "Sopra Steria",
    fonction: "Chef de Projet"
};

*/

/*
const res2 = fusionnerGroupe([p2A, p2B], arbitragesCas2);
console.log("\n--- Cas 2 : Avec arbitrages utilisateur ---");
console.log("Entreprise (attendu: 'Sopra Steria') ->", res2.entreprise);
console.log("Fonction (attendu: 'Chef de Projet') ->", res2.fonction);
console.log("Remarque non dupliquée (attendu: 'Contact LinkedIn') ->", res2.remarque);



const p4A = new Prospect("", "Roux", "Thomas", "Decathlon", "Data Analyst", "t.roux@decathlon.com", "0622334455", "", "");
const p4B = new Prospect("", "Roux", "Thomas", "", "", "t.roux@decathlon.com", "", "0711223344", "Import vCard mobile");

const res4 = fusionnerGroupe([p4A, p4B]);
console.log("\n--- Cas 4 : Aucun domaine dans le groupe ---");
console.log("Domaine (attendu: '') ->", JSON.stringify(res4.domaine));
console.log("Tel1 / Tel2 (attendu: '0622334455' / '0711223344') ->", res4.tel1, "/", res4.tel2);

*/

/*
const p3A = new Prospect("Finance", "Petit", "Emma", "AXA", "Actuaire", "emma.petit@axa.fr", "0601020304", "", "Note 1");
const p3B = new Prospect("Finance", "Petit", "Emma", "AXA", "", "", "0605060708", "", "Note 2");
const p3C = new Prospect("", "Petit", "Emma", "AXA", "", "emma.petit@axa.fr", "0609101112", "", "Note 1"); // Note 1 en doublon + 3e numéro

const res3 = fusionnerGroupe([p3A, p3B, p3C]);
console.log("\n--- Cas 3 : Groupe de 3 fiches doublons ---");
console.log("Tel1 (attendu: '0601020304') ->", res3.tel1);
console.log("Tel2 (attendu: '0605060708') ->", res3.tel2);
console.log("Remarque (attendu: 'Note 1 | Note 2') ->", res3.remarque);

*/


/* TEST DES 5 fonctions a la chaine 



// 1. Jeu de données initial (5 fiches : 1 unique + 2 paires de doublons)
const ficheUnique = new Prospect("Énergie", "Garnier", "Sophie", "EDF", "Ingénieure", "s.garnier@edf.fr", "0600000001", "", "Contact salon");

// Groupe 0 : Bob (Conflit sur 'entreprise' et 'fonction')
const bobBase = new Prospect("Informatique", "Leroy", "Bob", "Atos", "Développeur", "bob.leroy@mail.com", "0611111111", "", "Note base");
const bobVCard = new Prospect("", "Leroy", "Bob", "Thales", "Lead Dev", "bob.leroy@mail.com", "0722222222", "", "Note vCard");

// Groupe 1 : Chloé (Complémentarité sans conflit, vCard avec domaine vide)
const chloeBase = new Prospect("Finance", "Blanc", "Chloé", "AXA", "", "c.blanc@axa.fr", "0633333333", "", "");
const chloeVCard = new Prospect("", "Blanc", "Chloé", "", "Analyste", "c.blanc@axa.fr", "06.33.33.33.33", "", "Rencontre UTT");

const listeInitiale = [ficheUnique, bobBase, chloeBase, bobVCard, chloeVCard];

// 2. Étape 1 : Séparation des uniques et des groupes de doublons
const { uniques, doublons } = analyserDoublons(listeInitiale);
console.log("Nombre de fiches uniques (attendu: 1) ->", uniques.length);
console.log("Nombre de groupes de doublons (attendu: 2) ->", doublons.length);

// 3. Étape 2 : Détection des conflits sur chaque groupe (simulation de la CLI )
console.log("Conflits Groupe 0 (Bob) ->", detecterConflits(doublons[0]));
console.log("Conflits Groupe 1 (Chloé) ->", detecterConflits(doublons[1]));

// Simulation des arbitrages saisis par l'utilisateur (alignés sur l'index des groupes)
const listeArbitrages = [
    { entreprise: "Thales", fonction: "Lead Dev" }, // Choix pour le groupe 0 (Bob)
    {}                                              // Aucun conflit pour le groupe 1 (Chloé)
];

// 4. Étape 3 : Fusion globale
const listeFinale = fusionnerDoublons(uniques, doublons, listeArbitrages);

console.log("\n--- RÉSULTAT FINAL (attendu: 3 fiches au total) ---");
console.log("Nombre total de prospects finaux ->", listeFinale.length);

listeFinale.forEach((p, index) => {
    console.log(`[${index}] ${p.prenom} ${p.nom} | Domaine: ${p.domaine} | Entreprise: ${p.entreprise} | Poste: ${p.fonction} | Tels: ${p.tel1}, ${p.tel2} | Remarque: ${p.remarque}`);
});

// 5. Vérification bonus : appel sans listeArbitrages (test du paramètre par défaut = [])
const listeSansArbitrage = fusionnerDoublons(uniques, doublons);
console.log("\nTest appel sans arbitrages (attendu: 3 fiches, pas d'erreur) ->", listeSansArbitrage.length);

*/

/* TEST DES FONCTIONS CREERDATEVALIDE ET EXTRAIREDATEREMARQUE


console.log("Date valide (28/11/2026)   ->", creerDateValide(2026, 10, 28)); // Attendu : objet Date
console.log("Date impossible (31/02)    ->", creerDateValide(2026, 1, 31));  // Attendu : null

console.log("Format français (14/03)    ->", extraireDateRemarque("Vu au salon le 14/03/26"));
console.log("Format ISO (2026-11-30)    ->", extraireDateRemarque("Relance prévue 26-11-30"));
console.log("Plusieurs dates (garde max)->", extraireDateRemarque("Appel 01/05/2026 | Mail 15/10/26"));
console.log("Sans date ou fausse date   ->", extraireDateRemarque("Contact LinkedIn 31/02/26")); // Attendu : null

*/


/* TEST DE LA FONCTION TRIERPARDATEREMARQUE 


const pMars      = new Prospect("IT", "TechCorp", "Paul",  "Martin",  "Dev",    "0601010101", "", "paul@test.fr",  "Salon le 14/03/2026");
const pNovembre  = new Prospect("IT", "DataSoft", "Léa",   "Bernard", "Lead",   "0602020202", "", "lea@test.fr",   "Relance prévue 2026-11-30");
const pFusionne  = new Prospect("IT", "WebCo",    "Marc",  "Dupont",  "CTO",    "0603030303", "", "marc@test.fr",  "Appel 01/05/2026 | Mail 15/10/2026");
const pSansDate  = new Prospect("IT", "CloudNet", "Nina",  "Petit",   "RH",     "0604040404", "", "nina@test.fr",  "Contact LinkedIn sans date");
const pFausseDate = new Prospect("IT", "SecurIT",  "Sami",  "Roux",    "Admin",  "0605050505", "", "sami@test.fr",  "RDV impossible le 31/02/2026");

const listeDepart = [pSansDate, pMars, pFausseDate, pFusionne, pNovembre];

// 1. Test du tri décroissant par défaut (du plus récent au plus ancien)
const triDesc = trierParDateRemarque(listeDepart);
console.log("1. Tri décroissant (défaut) ->", triDesc.map(p => `${p.prenom} (${p.remarque})`));
// Attendu : Léa (30/11), Marc (15/10), Paul (14/03), puis Nina et Sami à la fin

// 2. Test du tri croissant ("asc" : du plus ancien au plus récent)
const triAsc = trierParDateRemarque(listeDepart, "asc");
console.log("\n2. Tri croissant ('asc')   ->", triAsc.map(p => `${p.prenom} (${p.remarque})`));
// Attendu : Paul (14/03), Marc (15/10), Léa (30/11), puis Nina et Sami toujours à la fin

// 3. Vérification que listeDepart n'a pas été modifiée en place
console.log("\n3. Liste d'origine intacte ->", listeDepart.map(p => p.prenom));
// Attendu : ['Nina', 'Paul', 'Sami', 'Marc', 'Léa'] (ordre inchangé)

*/







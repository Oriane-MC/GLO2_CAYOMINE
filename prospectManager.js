const Prospect = require('./prospect.js');
const normalizePhone  = require('./phoneNormalizer.js');

/** EF03 : la detection des doublons.
2 objets Propspect p1 et p2 sont des doublons
si au moins un des 3 criteres sont verifer:


1-meme email
2-meme telephone, au minimum un numero de telephone identique
3-meme(nom,prenom,entreprise)

@param Prospect p1 // une fiche prospect
@param Prospect p2 // une autre fiche prospect
@return boolean // true si les deux fiches sont des doublons, false sinon

*/

function sontDoublons(p1, p2) {
    if (p1.email && p2.email && p1.email.trim().toLowerCase() === p2.email.trim().toLowerCase()) { //on verifie que les emails sont non vide et ensuite si ils sont identiques en ignorant les espaces (trim()) et les majuscule (toLowerCase())
        return true //on sort de la fonction, si on au moins un email identique, on a trouve un critere de doublon
    }



    const telsp1 = [normalizePhone(p1.tel1), normalizePhone(p1.tel2)].filter(Boolean); //on parcourt le tableau de chaine et on ne garde que les chaine qui ne renvoie pas false, c'est à dire qui ne font pas partie des 8 valeurs définit comme falsy par Boolean()
    const telsp2 = [normalizePhone(p2.tel1), normalizePhone(p2.tel2)].filter(Boolean);
    const telcommun = telsp1.some(tel => telsp2.includes(tel)); //on verifie si au moin un numero de telephone dans p1 est dans p2, si c'est vrai .some() renvoie true
    if (telcommun) {
        return true; // on sort de la fonction, on a trouve un critere
    }


    if (p1.nom && p1.prenom && p1.entreprise && p2.nom && p2.prenom && p2.entreprise) { //on verifie que les informations sont non vide et ensuite les conditions
        const memeNom = p1.nom.trim().toLowerCase() === p2.nom.trim().toLowerCase();
        const memePrenom = p1.prenom.trim().toLowerCase() === p2.prenom.trim().toLowerCase();
        const memeEntreprise = p1.entreprise.trim().toLowerCase() === p2.entreprise.trim().toLowerCase();

if(memeNom && memePrenom && memeEntreprise){    //on verifie que les informations sont non vide et ensuite les conditions
    return true;
        }
    }

return false; // les deux fiches sont bien distincts

}


/* Pour completer EF03, il faut que l'on puisse scanner un tableau de fiches prospect 
et qui renverra deux tableaux, l'un avec les fiches qui n'ont pas de doublons
et l'autre avec les fiches qui ont des doublons donc des paires de fiches. */


/*
 * EF03 : analyse une liste de fiches prospects pour séparer les fiches uniques des groupes de doublons
 * 
 
 * @param {Prospect[]} listeProspects - Tableau de fiches Prospect à analyser
 * @returns {{ uniques: Prospect[], doublons: Prospect[][] }}
*/


function analyserDoublons(listeProspects) {
    const uniques = []; // notre liste de fiches uniques
    const doublons = []; // notre liste de groupes de fiches doublons (une liste de groupe de fiches doublons)
    const dejaTraite = new Array(listeProspects.length).fill(false); // notre liste qui traite si une fiche a deja ete traite pour eviter de la traiter deux fois, de  meme taille que la liste de fiches prospects, initialisee a false pour toutes les fiches 

    for (let i = 0; i < listeProspects.length; i++) { // on parcourt la liste de fiches prospects cible
        if (dejaTraite[i]) {
            continue;
        }

        const groupe = [listeProspects[i]];
        dejaTraite[i] = true;

        for (let j = i + 1; j < listeProspects.length; j++) {     // on parcourt la lise juste apres la fiche cible pour eviter de comparer deux fois les memes fiches
            if (!dejaTraite[j] && sontDoublons(listeProspects[i], listeProspects[j])) {     // on regarde si la fiche j n'a pas deja ete traite et si elle est un doublon de la fiche i
                groupe.push(listeProspects[j]);    // si c'est le cas, on l'ajoute au groupe de la fiche i car on a trouve un doublon
                dejaTraite[j] = true;    // on met la fiche j comme deja traitee pour ne pas la traiter deux fois
            }
        }
        // ici, on fait le tri entre les groupe de fiches uniques et les groupes de fiches doublons en les ajoutants dans leurs tableaux respectifs, si le groupe ne contient qu'une seule fiche, c'est une fiche unique, sinon c'est un groupe de fiches doublons
        if (groupe.length === 1) {
            uniques.push(groupe[0]);
        } else {
            doublons.push(groupe);
        }
    }

    return { uniques, doublons }; // on renvoie les deux liste (fiches unique et groupes de fiches doublons) pour les tester dans testManager.js
}




/* Passons maintenant EF01 et EF02 = la fusion des doublons.
Ici l'objectif est à partir d'un groupe de fiches doublons de fusionner les informations pour n'avoir qu'une seule fiche prospect.
On va donc créer une fonction qui prend en parametre un groupe de fiches doublons et qui renvoie une seule fiche prospect fusionnée.
*/


/*
  EF02 : Repère les champs simples qui ont plusieurs valeurs différentes dans un groupe de doublons.
  @param {Prospect[]} groupe - Un groupe de fiches doublons
  @returns {Object} Un objet listant uniquement les champs en conflit (ex: { fonction: ["Développeur", "Chef de projet"] })

 */


function detecterConflits(groupe) {
    const champsSimples = ["domaine", "nom", "prenom", "entreprise", "fonction", "email"];
    const conflits = {};

    for (const champ of champsSimples) {
        const valeursDistinctes = [];

        for (const p of groupe) {
            // On ignore les champs vides ou composés uniquement d'espaces
            if (p[champ] && p[champ].trim() !== "") {
                const valeurPropre = p[champ].trim();

                // On ajoute la valeur seulement si on ne l'a pas déjà vue dans ce groupe
                if (!valeursDistinctes.includes(valeurPropre)) {
                    valeursDistinctes.push(valeurPropre); //ajout de notre champ distinct dans 
                }
            }
        }

        // S'il y a strictement plus d'une valeur différente, il y a un conflit à arbitrer
        if (valeursDistinctes.length > 1) {
            conflits[champ] = valeursDistinctes;
        }
    }

    return conflits; // on renvoie l'objet conflit qui contient seulement les champs en conflits d'un groupe de fiches de prospect doublons, avec les valeurs pour chaque champ 
}



// Apres avoir detecter les conflits dans un groupe, on souahite fusionner ce meme groupe en renvoyer une seule fiche prospect

/*
@param {Prospect[]} groupe - Le groupe de fiches doublons à fusionner
@param {Object} arbitrages - Choix de l'utilisateur pour les champs en conflit (ex: { fonction: "Lead Dev" })
@returns {Prospect} La fiche Prospect unique et consolidée
*/


function fusionnerGroupe(groupe, arbitrages = {}) {
    const choisirChamp = (champ) => { //on utilise une fonction interne pour prendre la reponse de l'utlisateur comme champ finale
        if (arbitrages[champ] !== undefined && arbitrages[champ].trim() !== "") {
            return arbitrages[champ].trim();
        }
        for (const p of groupe) { //on parcourt les fiches prospect et on garde le premier champ non vide
            if (p[champ] && p[champ].trim() !== "") {
                return p[champ].trim();
            }
        }
        return ""; // si l'ensemble des fiches ont ce champ vide, on renvoie rien ""
    };

    // Consolidation et dédoublonnage des téléphones normalisés
    const telsUniques = new Set(); // on creer un tableau de numero unique donc pas de doublons possible
    for (const p of groupe) { //on parcourt nos fiches prospect du groupe
        for (const brut of [p.tel1, p.tel2]) { // pour chacune des 2 numeros de telephone associée a un prospect, on lui applique la fonction normalizePhone() et si le numero est correct on le met dans notre tableau telsUnique
            const propre = normalizePhone(brut);
            if (propre) {
                telsUniques.add(propre);
            }
        }
    }
    const listeTels = Array.from(telsUniques); // on transforme notre tableau pour pouvoir lire les case 0(pour tel1) et 1 (pour tel2) d'une fiche
    const tel1 = listeTels[0] || "";
    const tel2 = listeTels[1] || "";

    // Fusion des remarques distinctes
    const remarquesDistinctes = [];
    for (const p of groupe) {
        if (p.remarque && p.remarque.trim() !== "") { // la remarque associee a notre fiche n'est pas vide 
            const remPropre = p.remarque.trim();
            if (!remarquesDistinctes.includes(remPropre)) { // cette remarque du n'est pas deja presente dans notre liste
                remarquesDistinctes.push(remPropre); // on la met dans notre liste
            }
        }
    }
    const remarque = remarquesDistinctes.join(" | "); // on fait la somme des remarques de cette liste en les separant par "|" puis on met cette chaine dans la variable remarque

    return new Prospect(  // on renvoie un prospect avec les 9 arguments dans l'ordre attendu
        choisirChamp("domaine"),
        choisirChamp("nom"),
        choisirChamp("prenom"),
        choisirChamp("entreprise"),
        choisirChamp("fonction"),
        choisirChamp("email"),
        tel1,
        tel2,
        remarque
    );
}


//* Enfin on applique la fonction fusionnerGroupe() sur la liste de Doublons renvoyer par la function AnalyserDoublons() puis on ajoute la liste de fiche unique a celle que l'on recupera dans la fonction fusionnerDoublons



/*
  Finalaisation de EF01 et EF02 : Produit la liste finale des prospects après fusion de tous les groupes de doublons.
  @param {Prospect[]} uniques - Les fiches sans doublons issues de analyserDoublons
  @param {Prospect[][]} groupesDoublons - Les groupes de doublons issus de analyserDoublons
  @param {Object[]} listeArbitrages - Tableau des objets d'arbitrage aligné par index sur groupesDoublons qui recupere le choix de l'utlisateur pour chaque groupe
  @returns {Prospect[]} La liste complète des prospects prêts pour la vérification finale et l'export
*/
function fusionnerDoublons(uniques, groupesDoublons, listeArbitrages = []) {
    const resultat = [...uniques]; // on met tous les elements de la liste unique dans la variable resultat en utlisant [...uniques] pour avoir une copie de la liste sans la modifier

    for (let i = 0; i < groupesDoublons.length; i++) { //ici, on utlise un index i pour faire le va et vient entre le tableau d'arbitrage qui rescence les choix de l'utilisateur et la liste de groupe de doublons associee a ce choix fait par l'utilisateur
        const arbitragesGroupe = listeArbitrages[i] || {}; // on place dans la variable arbitragesGroupe soit l'arbitrage s'il existe ou un objet vide 
        const ficheFusionnee = fusionnerGroupe(groupesDoublons[i], arbitragesGroupe); // on delegue la fusion du groupe i a notre fonction fusionnerGroupe puis on met l'objet prospect dans la variable ficheFusionnee
        resultat.push(ficheFusionnee); //enfin on ajoute cette objet a la fin du tableau resultat qui contient deja nos prospects uniques
    }

    return resultat; //on renvoie notre liste de prospect 
}




/* EF05 : exctraction de la date plus recente present dans le champ remarque puis le tri de la liste des prospects de la plus recent a la plus ancienne

On extrait d'abor la date la plus recente dans le champ remarque d'un objet prospect avec la fonction extraireDateRemarque()

@param {string} remarque : le texte du champ remarque
@returns {Date | null} : l'objet Date correspondant ou null si aucune date valide n'est trouvee

*/


/*
  Vérifie qu'une date existe réellement dans le calendrier
  (bloque les erreurs humain que regex laisse passer comme "31/02/2026" ou "99/99/2026").
*/
function creerDateValide(annee, mois, jour) {
    const dateObj = new Date(annee, mois, jour);
    // On vérifie que la date n'est pas NaN ET que JavaScript n'a pas fait de débordement automatique sur le mois ou le jour suivant
    if (
        !isNaN(dateObj.getTime()) &&
        dateObj.getFullYear() === annee &&
        dateObj.getMonth() === mois &&
        dateObj.getDate() === jour
    ) {
        return dateObj;
    }
    return null;
}

/*
  Utilitaire EF05 : Extrait la date la plus récente trouvée dans une remarque.
  Reconnaît les formats JJ/MM/AAAA (ex: 15/11/2026) et AAAA-MM-JJ (ex: 2026-11-15).
*/
function extraireDateRemarque(remarque) {
    if (!remarque || remarque.trim() === "") { // on filtre les remarques null ou vides
        return null;
    }

    const datesTrouvees = []; // on crée une liste où l'on va mettre nos dates

    // 1. Recherche des dates au format français JJ/MM/AAAA
    const regexFR = /\b(\d{2})\/(\d{2})\/(\d{4})\b/g; // on récupère les chaînes possédant exactement 2 chiffres, un slash, 2 chiffres, un slash et 4 chiffres (ex : 15/11/2026)
    let match;
    while ((match = regexFR.exec(remarque)) !== null) { // on parcourt la chaîne remarque avec .exec() pour trouver un texte qui vérifie regexFR et on crée un tableau dans lequel l'index 0 contient l'ensemble de la chaîne et les index suivants le découpage fait entre parenthèses dans regexFR
        const jour = parseInt(match[1], 10);
        const mois = parseInt(match[2], 10) - 1; // En JavaScript, l'objet Date indexe les mois à partir de 0 (0 = janvier, 11 = décembre), donc on retire 1 au mois saisi par l'utilisateur pour récupérer le bon mois
        const annee = parseInt(match[3], 10);

        const dateValide = creerDateValide(annee, mois, jour);
        if (dateValide !== null) { // on ajoute notre objet Date uniquement si la date existe vraiment dans le calendrier
            datesTrouvees.push(dateValide);
        }
    }

    // 2. Recherche des dates au format ISO AAAA-MM-JJ
    const regexISO = /\b(\d{4})-(\d{2})-(\d{2})\b/g; // on fait de même que pour l'expression ci-dessus mais avec ce format (2026-11-18)
    while ((match = regexISO.exec(remarque)) !== null) {
        const annee = parseInt(match[1], 10); 
        const mois = parseInt(match[2], 10) - 1;
        const jour = parseInt(match[3], 10);

        const dateValide = creerDateValide(annee, mois, jour);
        if (dateValide !== null) {
            datesTrouvees.push(dateValide);
        }
    }

    if (datesTrouvees.length === 0) {
        return null;
    }

    // S'il y a plusieurs dates dans la remarque (ex: après fusion avec " | "), on garde la plus récente
    datesTrouvees.sort((a, b) => b.getTime() - a.getTime()); // on reutlisse la fonction .getTime() qui permet d'avoir la durree d'une date en la comparant au 1 janvier 1970 pour pouvoir trier notre tableau de la plus recente a la plus ancienne
    return datesTrouvees[0]; // la fonction .sort() met la date la plus recente en premier en regardant le signe de la soustraction (si positif sa veut dire b est plus recent que a donc il met b puis a dans la liste datesTrouvees)
}

/*EF05 : on finalise notre trie en prenant une liste de prospects et en trian cette liste selon la date extraite dans leurs remarques en utlisant la fonction extraireDateRemarque,
on placera les prospects sans date a la fin de la liste

@param {prospect[]} listeProspects : notre liste de prospect que l'on souhaite trier
@param {string} l'ordre : l'ordre choisit par default pour le trie est decroissant "desc" du plus recent au plus ancien 
@returns {prospect[]} : notre nouvelle liste triée sans modifier celle d'entrer 

*/
function trierParDateRemarque(listeProspects, ordre = "desc") {
    return [...listeProspects].sort((a, b) => { //on fait la copie de notre liste de depart listeProspects puis on prend un couple de prospect a et b dans cette copie que l'on va trier
        const dateA = extraireDateRemarque(a.remarque); //on met recupere la remarque associee a notre prospect a et on lui applique la fonction extraireDateRemarque qui renvoie soit null ou une liste ordonner de date 
        const dateB = extraireDateRemarque(b.remarque); //on fait de meme pour le prospect b

        // 1. Gestion des fiches sans date : toujours envoyées à la fin de la liste
        if (dateA === null && dateB === null) return 0;
        if (dateA === null) return 1; // si a possede une date null et b non alors on renvoie un nombre positif qui indique a la fonction .sort() de mettre a apres b 
        if (dateB === null) return -1; // dans le cas contraire, on garde a avant b

        // 2. Comparaison chronologique en millisecondes entre deux dates valides
        if (ordre === "asc") { // si les deux dates sont valide et non null, et que l'ordre a est ascendant "asc" du plus ancien au plus recent
            return dateA.getTime() - dateB.getTime(); //on calcule la soustraction entre la duree de la date a et celle de la date b et on trie de la date la plus ancienne a la plus recente
        }
        return dateB.getTime() - dateA.getTime(); // on trie nos deux prospect du plus recent au plus ancien "desc"
    });
}




module.exports = { sontDoublons, analyserDoublons, detecterConflits, fusionnerGroupe, fusionnerDoublons, creerDateValide, extraireDateRemarque, trierParDateRemarque} ; //on exporte un objet contenant les fonctions 




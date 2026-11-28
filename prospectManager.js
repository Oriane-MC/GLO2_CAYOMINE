const Prospect = require('./prospect.js');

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



    const telsp1 = [p1.tel1, p1.tel2].filter(Boolean).map(t => t.replace(/[\s.-]/g, "")); //on parcourt le tableau de chaine et on ne garde que les chaine qui ne renvoie pas false, c'est à dire qui ne font pas partie des 8 valeurs définit comme falsy par Boolean()
    const telsp2 = [p2.tel1, p2.tel2].filter(Boolean).map(t => t.replace(/[\s.-]/g, ""));
    const telcommun = telsp1.some(tel => telsp2.includes(tel)); //on verifie si au moin un numero de telephone dans p1 est dans p2, si c'est vrai .some() renvoie true
    if (telcommun) {
        return true; // on sort de la fonction, on a trouve un critere
    }


    if (p1.nom && p1.prenom && p1.entreprise && p2.nom && p2.prenom && p2.entreprise) { //on verifie que les informations sont non vide et ensuite les conditions
        const memeNom = p1.nom.toLowerCase() === p2.nom.toLowerCase();
        const memePrenom = p1.prenom.toLowerCase() === p2.prenom.toLowerCase();
        const memeEntreprise = p1.entreprise.toLowerCase() === p2.entreprise.toLowerCase();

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



module.exports = { sontDoublons, analyserDoublons, detecterConflits } ; //on exporte un objet contenant les trois fonctions 




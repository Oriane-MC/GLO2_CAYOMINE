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

        const groupe = [];
        const file = [i]; // on cree un tableau file qui contient l'index de la fiche cible i, on va utiliser ce tableau pour parcourir les fiches doublons de la fiche cible
        dejaTraite[i] = true;

        while (file.length > 0) {
            const indexCourant = file.shift(); // on récupère et retire le premier indice de la file (FIFO)
            const ficheCourante = listeProspects[indexCourant];
            groupe.push(ficheCourante); // on l'ajoute officiellement au groupe de doublons

            // On compare ficheCourante avec TOUTES les fiches non encore traitées
            for (let j = 0; j < listeProspects.length; j++) {
                if (!dejaTraite[j] && sontDoublons(ficheCourante, listeProspects[j])) {
                    dejaTraite[j] = true; // on verrouille la fiche j pour éviter qu'elle soit ajoutée deux fois à la file
                    file.push(j); // on met j à la fin de la file pour qu'il cherche ses propres doublons à son tour
                }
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




/**
 * Retourne la date du jour au format JJ/MM/AA conforme à la grammaire ABNF BaseProspect.
 * @returns {string}
 */
function obtenirDateDuJourFormatee() {
    const aujourdhui = new Date();
    const jour = String(aujourdhui.getDate()).padStart(2, "0");
    const mois = String(aujourdhui.getMonth() + 1).padStart(2, "0");
    const annee = String(aujourdhui.getFullYear()).slice(-2);
    return `${jour}/${mois}/${annee}`;
}


// Apres avoir detecter les conflits dans un groupe, on souahite fusionner ce meme groupe en renvoyer une seule fiche prospect

/*
@param {Prospect[]} groupe - Le groupe de fiches doublons à fusionner
@param {Object} arbitrages - Choix de l'utilisateur pour les champs en conflit (ex: { fonction: "Lead Dev" })
@returns {Prospect} La fiche Prospect unique et consolidée
*/


function fusionnerGroupe(groupe, arbitrages = {}) {
    const choisirChamp = (champ) => { // on utilise une fonction interne pour prendre la reponse de l'utilisateur comme champ final
        if (arbitrages[champ] !== undefined && arbitrages[champ].trim() !== "") {
            return arbitrages[champ].trim(); // on renvoie le champ choisi par l'utilisateur s'il est défini et non vide
        }
        for (const p of groupe) { // on parcourt les fiches prospect et on garde le premier champ non vide
            if (p[champ] && p[champ].trim() !== "") {
                return p[champ].trim(); // si l'utilisateur n'a pas fait de choix, on prend le premier champ non vide du groupe
            }
        }
        return ""; // si l'ensemble des fiches ont ce champ vide, on renvoie rien ""
    };

    // Consolidation et dédoublonnage des téléphones normalisés
    const telsUniques = new Set(); // on crée un ensemble de numéros uniques donc pas de doublons possibles
    for (const p of groupe) { // on parcourt nos fiches prospect du groupe
        for (const brut of [p.tel1, p.tel2]) { // pour chacun des 2 numéros de téléphone associés à un prospect, on applique normalizePhone()
            const propre = normalizePhone(brut);
            if (propre) {
                telsUniques.add(propre);
            }
        }
    }
    const listeTels = Array.from(telsUniques); // on transforme notre Set en Tableau pour lire les cases 0 (tel1) et 1 (tel2)
    const tel1 = listeTels[0] || "";
    const tel2 = listeTels[1] || "";
    const telsSupplementaires = listeTels.slice(2); // on récupère les numéros supplémentaires s'il y en a plus de 2

    // Fusion des remarques distinctes avec mise en conformité ABNF
    const regexDebutNoteABNF = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/([0-9]{2}) [-:] /;
    const dateJour = obtenirDateDuJourFormatee();
    const remarquesDistinctes = [];

    for (const p of groupe) {
        if (p.remarque && p.remarque.trim() !== "") { // la remarque associée à notre fiche existe et n'est pas vide
            const sousNotes = p.remarque.split(";").map(r => r.trim()).filter(Boolean); // on découpe selon ";" puis on nettoie les espaces et les vides
            for (const note of sousNotes) {
                // Si la note (ex. issue d'une vCard) n'a pas de date au début, on ajoute la date du jour
                const noteConforme = regexDebutNoteABNF.test(note)
                    ? note
                    : `${dateJour} - ${note}`;

                if (!remarquesDistinctes.includes(noteConforme)) {
                    remarquesDistinctes.push(noteConforme); // on ajoute la note conforme dans notre liste
                }
            }
        }
    }

    // Conservation des numéros excédentaires (3e téléphone et suivants) au format ABNF valide
    if (telsSupplementaires.length > 0) {
        remarquesDistinctes.push(`${dateJour} - Autres tél : ${telsSupplementaires.join(", ")}`);
    }

    const remarque = remarquesDistinctes.join(" ; "); // on assemble les remarques en les séparant par " ; "

    return new Prospect( // on renvoie un prospect avec les 9 arguments dans l'ordre attendu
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




/* EF05 : exctraction de la date plus recente presente dans le champ remarque puis le tri de la liste des prospects de la plus recent a la plus ancienne

On extrait d'abord la date la plus recente dans le champ remarque d'un objet prospect avec la fonction extraireDateRemarque()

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
    if (!remarque || remarque.trim() === "") {
        return null;
    }

    const datesTrouvees = [];

    // 1. Format JJ/MM/AA
    const regexFR = /\b(\d{2})\/(\d{2})\/(\d{2})\b/g;
    let match;
    while ((match = regexFR.exec(remarque)) !== null) {
        const jour = parseInt(match[1], 10);
        const mois = parseInt(match[2], 10) - 1;
        const anneeStr = match[3];
        const anneeComplete = 2000 + parseInt(anneeStr, 10);

        const dateValide = creerDateValide(anneeComplete, mois, jour);
        if (dateValide !== null) {
            datesTrouvees.push(dateValide);
        }
    }

    // 2. Format ISO AA-MM-JJ 
    const regexISO = /\b(\d{2})-(\d{2})-(\d{2})\b/g;
    while ((match = regexISO.exec(remarque)) !== null) {
        const anneeStr = match[1];
        const mois = parseInt(match[2], 10) - 1;
        const jour = parseInt(match[3], 10);
        const anneeComplete = 2000 + parseInt(anneeStr, 10);

        const dateValide = creerDateValide(anneeComplete, mois, jour);
        if (dateValide !== null) {
            datesTrouvees.push(dateValide);
        }
    }

    if (datesTrouvees.length === 0) {
        return null;
    }

    datesTrouvees.sort((a, b) => b.getTime() - a.getTime());
    return datesTrouvees[0];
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


/*
  EF05 : Extrait toutes les notes datées individuelles sur l'ensemble des prospects
  et retourne une chronologie triée du plus ancien au plus récent ("asc").
  @param {Prospect[]} listeProspects
  @param {"asc" | "desc"} ordre - "asc" par défaut (du plus ancien au plus récent)
  @returns {Array<{ date: Date, dateFormatee: string, prospect: Prospect, texte: string }>}
*/


function extraireChronologieNotes(listeProspects, ordre = "asc") {
    const chronologie = [];

    for (const prospect of listeProspects) {
        if (!prospect.remarque || prospect.remarque.trim() === "") { //le champ remarque associee au prospect est vide ou n'existe pas, on passe au prospect suivant
            continue;
        }

        const notes = prospect.remarque
            .split(";") // on decoupe la chaine remarque selon ";"
            .map(n => n.trim()) // on retire les espaces en debut et fin de chaine avec .trim()
            .filter(Boolean); // on filtre les remarques vides ("" ou "   ") avec .filter(Boolean)

        for (const note of notes) {
            const dateNote = extraireDateRemarque(note);    // on utilise la fonction extraireDateRemarque() pour recuperer la date de la remarque, si elle existe, sinon on recupere null
            if (dateNote !== null) {    // si la date est valide, on cree un objet avec la date, le prospect et le texte de la remarque sans la date
                const textePropre = note.replace(/^\d{2}\/\d{2}\/\d{2}\s*[-:]\s*/, "").trim();     // on remplace la date au debut de la chaine par une chaine vide et on enleve les espaces en debut et fin de chaine avec .trim()
                const jour = String(dateNote.getDate()).padStart(2, "0"); //on convertit notre jour en chaine de caractere et on ajoute un 0 devant le jour si il est inferieur a 10 avec .padStart(2, "0")
                const mois = String(dateNote.getMonth() + 1).padStart(2, "0");
                const annee = String(dateNote.getFullYear()).slice(-2); //on extrait les 2 derniers chiffres de l'année avec .slice(-2)

                chronologie.push({
                    date: dateNote,
                    dateFormatee: `${jour}/${mois}/${annee}`,
                    prospect,
                    texte: textePropre
                });
            }
        }
    }

    chronologie.sort((a, b) => {
        return ordre === "desc"
            ? b.date.getTime() - a.date.getTime() // du plus recent au plus ancien
            : a.date.getTime() - b.date.getTime(); // sinon on garde le tri par defaut du plus ancien au plus recent
    });

    return chronologie;
}







module.exports = { sontDoublons, analyserDoublons, detecterConflits, fusionnerGroupe, fusionnerDoublons, creerDateValide, extraireDateRemarque, trierParDateRemarque, extraireChronologieNotes} ; //on exporte un objet contenant les fonctions 




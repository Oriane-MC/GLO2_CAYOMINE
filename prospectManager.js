const Prospect = require('./oriane.js');

/** EF03 : la detection des doublons.
2 objets Propspect p1 et p2 sont des doublons
si au moins un des 3 criteres sont verifer:


1-meme email
2-meme telephone
3-meme(nom,prenom) et entreprise

@param Prospect p1 // une fiche prospect
@param Prospect p2 // une autre fiche prospect
@return boolean // true si les deux fiches sont des doublons, false sinon

*/

function sontDoublons(p1,p2){
    if (p1.email && p2.email && p1.email.trim().toLowerCase() === p2.email.trim().toLowerCase()){ //on verifie que les emails sont non vide et ensuite si ils sont identiques en ignorant les espaces (trim()) et les majuscule (toLowerCase())
        return true //on sort de la fonction, si on au moins un email identique, on a trouve un critere de doublon
    }



const telsp1 = [p1.tel1, p1.tel2].filter(Boolean).map(t => t.replace(/[\s.-]/g, "")); //on parcourt le tableau de chaine et on ne garde que les chaine qui ne renvoie pas false, c'est à dire qui ne font pas partie des 8 valeurs définit comme falsy par Boolean()
const telsp2 = [p2.tel1, p2.tel2].filter(Boolean).map(t => t.replace(/[\s.-]/g, "")); 
const telcommun = telsp1.some(tel => telsp2.includes(tel)); //on verifie si au moin un numero de telephone dans p1 est dans p2, si c'est vrai .some() renvoie true
if(telcommun){
    return true; // on sort de la fonction, on a trouve un critere
}


if(p1.nom && p1.prenom && p1.entreprise && p2.nom && p2.prenom && p2.entreprise){ //on verifie que les informations sont non vide et ensuite les conditions
const memeNom = p1.nom.toLowerCase() === p2.nom.toLowerCase();
const memePrenom = p1.prenom.toLowerCase() === p2.prenom.toLowerCase();
const memeEntreprise = p1.entreprise.toLowerCase() === p2.entreprise.toLowerCase();

if(memeNom && memePrenom && memeEntreprise){ //on verifie que les informations sont non vide et ensuite les conditions
    return true;
}
return false; // les deux fiches sont bien distincts
}


}



module.exports =  sontDoublons ; // pour pouvoir utiliser la fonction dans d'autres fichiers comme testManager.js, on l'exporte avec module.exports


/* Pour completer EF03, il que l'on puisse scanner un tableau de fiches prospect 
et qui renverra deux tableaux, l'un avec les fiches qui n'ont pas de doublons
et l'autre avec les fiches qui ont des doublons donc des paires de fiches. */
const Prospect = require ('./oriane.js'); // on importe la classe Prospect depuis le fichier oriane.js
const sontDoublons = require ('./prospectManager.js'); // on fait de meme pour la fonction sontDoublons 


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
    "Boissons et fontaine à eau",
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


console.log("Fiches identiques :" , sontDoublons(alberti,smith));

console.log("Doublon par email :" , sontDoublons(alberti,doublonParEmail));
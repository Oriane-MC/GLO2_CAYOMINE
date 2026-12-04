const assert = require("assert");
const Prospect = require("./prospect.js");
const { extraireChronologieNotes } = require("./prospectManager.js");

// 1. Création de fiches de test couvrant tous les cas limites
const alice = new Prospect(
    "IT",
    "Martin",
    "Alice",
    "TechCorp",
    "CTO",
    "alice@techcorp.fr",
    "0601020304",
    "",
    "10/01/25 - Rencontre salon ; 20/03/25 - Signature contrat ; Autres tél : 0699887766"
);

const bob = new Prospect(
    "Énergie",
    "Durand",
    "Bob",
    "GreenPower",
    "Directeur",
    "bob@greenpower.fr",
    "0611223344",
    "",
    "05/02/25 - Appel découverte ; Note libre sans date"
);

const charlie = new Prospect(
    "Finance",
    "Petit",
    "Charlie",
    "BanquePlus",
    "Analyste",
    "charlie@banqueplus.fr",
    "0655443322",
    "",
    "" // Remarque vide
);

const listeProspects = [alice, bob, charlie];

// 2. Test du tri par défaut ("asc" : du plus ancien au plus récent)
const chronoAsc = extraireChronologieNotes(listeProspects);

chronoAsc.forEach(item => {
    console.log(`[${item.dateFormatee}] ${item.prospect.prenom} ${item.prospect.nom} : ${item.texte}`);
});

/*
 * Projet GL02 - RegistreTPE
 * Interface en ligne de commande
 */

// Importation des modules
const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Importation des fichiers du projet
const VCardParser = require('./vCardParser');
const BaseProspectParser = require('./baseProspectParser');
const BaseProspectExporter = require('./baseProspectExporter');
const { calculerStatistiques } = require('./statistics');
const VCardExporter = require('./vCardExporter');

// Importation des fonctions de gestion des doublons
const {
    analyserDoublons,
    detecterConflits,
    fusionnerDoublons,
    extraireChronologieNotes
} = require('./prospectManager');

// Liste des domaines autorisÃ©s
const domainesValides = [
    'Nettoyage de locaux',
    'Portiques de sÃ©curitÃ©',
    'SÃ©curitÃ© Ã©lectronique',
    'Transport (fret et express)',
    'Travaux et amÃ©nagement',
    'VÃ©hicules Utilitaires LÃ©gers',
    'Transport',
    'ComptabilitÃ© et gestion',
    'Cession et transmission entreprise',
    'Permanence TÃ©lÃ©phonique',
    'Recouvrement amiable et judiciaire',
    'Boissons et fontaine Ã  eau',
    'Imprimante Multifonction & Photocopieur'
];

// CrÃ©ation de l'interface pour poser des questions
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Si l'entrÃ©e est fermÃ©e pendant une question (mode non interactif), on arrÃªte proprement
let questionEnCours = false;
rl.on('close', function() {
    if (questionEnCours) {
        console.error("\nEntrÃ©e interrompue : opÃ©ration annulÃ©e, aucun fichier produit.");
        process.exit(1);
    }
});

// Fonction pour poser une question Ã  l'utilisateur
function poserQuestion(question) {
    return new Promise(function(resolve) {
        questionEnCours = true;
        rl.question(question, function(reponse) {
            questionEnCours = false;
            resolve(reponse.trim());
        });
    });
}

// ---------------------------------------------------------------------------
// Outils communs : erreurs (ENF02/ENF06), fichiers de sortie (ENF03/ENF04), arguments
// ---------------------------------------------------------------------------

// Affiche une erreur sur stderr et mÃ©morise un code de sortie non nul
function signalerErreur(message) {
    console.error(message);
    process.exitCode = 1;
}

// Bilan demandÃ© par l'ENF06
function bilanErreurs(nombre) {
    signalerErreur("\nAucun fichier produit (" + nombre + (nombre > 1 ? " erreurs)." : " erreur)."));
}

// Fonction pour afficher les erreurs (stderr) et les avertissements (stdout) avec le fichier et la ligne
function afficherMessages(titre, messages, enErreur) {
    if (messages.length > 0) {
        const afficher = enErreur ? console.error : console.log;

        afficher("\n" + titre);

        for (let i = 0; i < messages.length; i++) {
            afficher("- " + messages[i].file + ", ligne " + messages[i].line + " : " + messages[i].message);
        }
    }
}

// VÃ©rifie qu'on peut crÃ©er fichierSortie : il ne doit Ãªtre ni un fichier d'entrÃ©e ni un fichier existant
function sortieAutorisee(fichierSortie, fichiersEntree) {
    const sortie = path.resolve(fichierSortie);

    for (const entree of fichiersEntree) {
        if (path.resolve(entree) === sortie) {
            signalerErreur("Le fichier de sortie \"" + fichierSortie + "\" est aussi un fichier d'entrÃ©e : opÃ©ration annulÃ©e.");
            return false;
        }
    }

    if (fs.existsSync(sortie)) {
        signalerErreur("Le fichier de sortie \"" + fichierSortie + "\" existe dÃ©jÃ  : choisissez un autre nom (aucun Ã©crasement).");
        return false;
    }

    return true;
}

// Ã‰crit d'abord dans un fichier temporaire puis le renomme (pas de fichier partiel en cas d'interruption)
function ecrireFichierSecurise(fichierSortie, contenu) {
    const temporaire = fichierSortie + ".tmp-" + process.pid;

    try {
        fs.writeFileSync(temporaire, contenu, { encoding: 'utf8', flag: 'wx' });
        fs.renameSync(temporaire, fichierSortie);
        return true;
    } catch (erreur) {
        try {
            fs.unlinkSync(temporaire);
        } catch (e) {
            // rien Ã  nettoyer
        }
        signalerErreur("Impossible d'Ã©crire le fichier " + fichierSortie + " : " + erreur.message);
        return false;
    }
}

// Lit un fichier texte ; renvoie null (avec un message) s'il est introuvable ou illisible
function lireFichierTexte(fichier) {
    try {
        return fs.readFileSync(fichier, 'utf8');
    } catch (erreur) {
        signalerErreur("Fichier introuvable ou illisible : " + fichier);
        return null;
    }
}

// Lit et analyse un fichier avec un analyseur (BaseProspectParser ou VCardParser)
// Affiche avertissements et erreurs ; renvoie { resultat, nbErreurs } ou null si le fichier est illisible
function analyserFichier(fichier, Analyseur) {
    const contenu = lireFichierTexte(fichier);

    if (contenu === null) {
        return null;
    }

    const resultat = new Analyseur(fichier).parse(contenu);

    afficherMessages("Avertissements", resultat.warnings, false);
    afficherMessages("Erreurs", resultat.errors, true);

    return { resultat: resultat, nbErreurs: resultat.errors.length };
}

// Analyse les arguments d'une commande : arguments positionnels + options "--nom valeur"
function analyserArguments(arguments_, optionsAcceptees) {
    const positionnels = [];
    const options = {};
    let aide = false;

    for (let i = 0; i < arguments_.length; i++) {
        const argument = arguments_[i];

        if (argument === '-h' || argument === '--help') {
            aide = true;
        } else if (argument.startsWith('--')) {
            const nom = argument.slice(2);

            if (!optionsAcceptees.includes(nom)) {
                return { erreur: "Option inconnue : " + argument };
            }
            if (i + 1 >= arguments_.length) {
                return { erreur: "L'option " + argument + " attend une valeur." };
            }

            options[nom] = arguments_[i + 1];
            i++;
        } else {
            positionnels.push(argument);
        }
    }

    return { positionnels: positionnels, options: options, aide: aide };
}

// Transforme "Domaine A,Domaine B" en tableau de domaines valides (null si non fourni)
function lireListeDomaines(valeur) {
    if (valeur === undefined) {
        return { domaines: null };
    }

    const domaines = valeur.split(',').map(function(d) { return d.trim(); }).filter(Boolean);

    for (const domaine of domaines) {
        if (!domainesValides.includes(domaine)) {
            return { erreur: "Domaine inexistant : \"" + domaine + "\"" };
        }
    }

    return { domaines: domaines.length > 0 ? domaines : null };
}

// ---------------------------------------------------------------------------
// Aide (ENF02)
// ---------------------------------------------------------------------------

const AIDES = {
    'import-vcard': [
        "Utilisation : node cli.js import-vcard [--base base.txt] contacts.vcf [autres.vcf ...] sortie.txt",
        "  Ajoute les contacts vCard Ã  un fichier BaseProspect (--base) et produit un NOUVEAU fichier sortie.txt.",
        "  Les domaines manquants et les doublons sont demandÃ©s Ã  l'utilisateur. Aucun fichier existant n'est Ã©crasÃ©."
    ],
    'export-vcard': [
        "Utilisation : node cli.js export-vcard fichier.txt contacts.vcf [--domaines \"Domaine A,Domaine B\"]",
        "  Produit un fichier vCard Ã  partir d'un BaseProspect (tous les domaines par dÃ©faut)."
    ],
    'doublons': [
        "Utilisation : node cli.js doublons fichier.txt sortie.txt",
        "  RepÃ¨re les doublons d'un fichier BaseProspect, demande les choix et produit un NOUVEAU fichier sans doublons."
    ],
    'stats': [
        "Utilisation : node cli.js stats fichier.txt [--domaines \"Domaine A,Domaine B\"] [--sortie graphique.html]",
        "  Affiche le nombre de prospects par domaine et crÃ©e un graphique (statistiques.html par dÃ©faut)."
    ],
    'chronologie': [
        "Utilisation : node cli.js chronologie fichier.txt [asc|desc] [--domaines \"Domaine A,Domaine B\"] [--prospect texte]",
        "  Affiche les remarques datÃ©es du plus ancien au plus rÃ©cent (asc, par dÃ©faut) ou l'inverse (desc).",
        "  --prospect filtre sur le nom, le prÃ©nom ou l'entreprise."
    ]
};

// Fonction pour afficher l'aide
function afficherAide() {
    console.log("\n========== REGISTRETPE ==========");
    console.log("Gestion des prospects\n");

    console.log("Commandes disponibles :");
    console.log("  node cli.js --help");
    console.log("  node cli.js import-vcard [--base base.txt] contacts.vcf [autres.vcf ...] sortie.txt");
    console.log("  node cli.js export-vcard fichier.txt contacts.vcf [--domaines \"A,B\"]");
    console.log("  node cli.js doublons fichier.txt sortie.txt");
    console.log("  node cli.js stats fichier.txt [--domaines \"A,B\"] [--sortie graphique.html]");
    console.log("  node cli.js chronologie fichier.txt [asc|desc] [--domaines \"A,B\"] [--prospect texte]");

    console.log("\nDescription :");
    console.log("  import-vcard : ajouter des contacts vCard Ã  un BaseProspect (nouveau fichier)");
    console.log("  export-vcard : exporter les contacts vers un fichier vCard");
    console.log("  doublons     : dÃ©doublonner un fichier BaseProspect (nouveau fichier)");
    console.log("  stats        : afficher les statistiques par domaine");
    console.log("  chronologie  : afficher la chronologie des remarques");
    console.log("  --help       : afficher l'aide (aussi : node cli.js <commande> --help)");
    console.log("=================================\n");
}

// Erreur d'utilisation : message sur stderr, rappel de l'aide, code de sortie non nul
function erreurUtilisation(message, commande) {
    signalerErreur(message);
    signalerErreur("Utilisez node cli.js " + (commande ? commande + " " : "") + "--help pour afficher l'aide.");
}

async function choisirDomaine() {
    console.log("\nChoisissez un domaine :");

    for (let i = 0; i < domainesValides.length; i++) {
        console.log((i + 1) + ". " + domainesValides[i]);
    }

    let choix = 0;

    while (choix < 1 || choix > domainesValides.length) {
        let reponse = await poserQuestion("Votre choix : ");
        choix = Number(reponse);

        if (choix < 1 || choix > domainesValides.length || !Number.isInteger(choix)) {
            console.log("Choix incorrect. Veuillez recommencer.");
        }
    }

    return domainesValides[choix - 1];
}

async function completerDomaines(prospects) {
    for (let i = 0; i < prospects.length; i++) {
        if (!domainesValides.includes(prospects[i].domaine)) {
            console.log("\nDomaine manquant pour : "
                + prospects[i].prenom + " " + prospects[i].nom);

            prospects[i].domaine = await choisirDomaine();
        }
    }
}

// Fonction qui gÃ¨re les doublons et les conflits
async function gererDoublons(prospects) {
    const resultat = analyserDoublons(prospects);

    console.log("\nNombre de fiches sans doublon : " + resultat.uniques.length);
    console.log("Nombre de groupes de doublons : " + resultat.doublons.length);

    const listeArbitrages = [];

    for (let i = 0; i < resultat.doublons.length; i++) {
        const groupe = resultat.doublons[i];

        console.log("\nGroupe de doublons numÃ©ro " + (i + 1));

        for (let j = 0; j < groupe.length; j++) {
            console.log("\nFiche " + (j + 1));
            console.log("Nom : " + groupe[j].nom);
            console.log("PrÃ©nom : " + groupe[j].prenom);
            console.log("Entreprise : " + groupe[j].entreprise);
            console.log("Email : " + groupe[j].email);
        }

        // Recherche des champs qui prÃ©sentent des diffÃ©rences
        const conflits = detecterConflits(groupe);
        const arbitrages = {};

        // Demande Ã  l'utilisateur de choisir les valeurs Ã  conserver
        for (const champ in conflits) {
            console.log("\nConflit sur le champ : " + champ);

            const valeurs = conflits[champ];

            for (let j = 0; j < valeurs.length; j++) {
                console.log((j + 1) + ". " + valeurs[j]);
            }

            let choix = 0;

            while (choix < 1 || choix > valeurs.length) {
                const reponse = await poserQuestion("Quelle valeur conserver ? ");
                choix = Number(reponse);

                if (!Number.isInteger(choix) || choix < 1 || choix > valeurs.length) {
                    console.log("Choix incorrect.");
                }
            }

            arbitrages[champ] = valeurs[choix - 1];
        }

        listeArbitrages.push(arbitrages);
    }

    // Fusion des fiches aprÃ¨s les arbitrages
    return fusionnerDoublons(
        resultat.uniques,
        resultat.doublons,
        listeArbitrages
    );
}

// GÃ©nÃ¨re le BaseProspect final (domaines conservÃ©s), puis l'Ã©crit dans un nouveau fichier
function produireBaseProspect(prospects, domaines, fichierSortie) {
    const exporteur = new BaseProspectExporter({ fileName: fichierSortie });
    const resultatExport = exporteur.generate(prospects, domaines);

    afficherMessages("Erreurs d'export", resultatExport.errors, true);

    if (resultatExport.content === null) {
        bilanErreurs(resultatExport.errors.length);
        return false;
    }

    return ecrireFichierSecurise(fichierSortie, resultatExport.content);
}

// EF01 : importer un ou plusieurs fichiers vCard, Ã©ventuellement dans un BaseProspect existant
async function importerVCard(fichiersVCard, fichierSortie, fichierBase) {
    const fichiersEntree = fichierBase ? [fichierBase].concat(fichiersVCard) : fichiersVCard.slice();

    for (const fichier of fichiersEntree) {
        if (!fs.existsSync(fichier)) {
            signalerErreur("Fichier introuvable : " + fichier);
            return;
        }
    }

    if (!sortieAutorisee(fichierSortie, fichiersEntree)) {
        return;
    }

    // Tous les fichiers sont analysÃ©s avant tout traitement : on liste toutes les erreurs (ENF06)
    let nbErreurs = 0;
    let base = null;
    const prospectsVCard = [];

    if (fichierBase) {
        const analyse = analyserFichier(fichierBase, BaseProspectParser);

        if (analyse === null) {
            return;
        }
        nbErreurs += analyse.nbErreurs;
        base = analyse.resultat;
    }

    for (const fichier of fichiersVCard) {
        const analyse = analyserFichier(fichier, VCardParser);

        if (analyse === null) {
            return;
        }
        nbErreurs += analyse.nbErreurs;
        prospectsVCard.push(...analyse.resultat.prospects);
    }

    if (nbErreurs > 0) {
        bilanErreurs(nbErreurs);
        return;
    }

    if (prospectsVCard.length === 0) {
        console.log("Aucun prospect trouvÃ© dans les fichiers vCard.");
        return;
    }

    // ComplÃ©ter les domaines manquants (la mise en conformitÃ© des remarques est faite par fusionnerDoublons)
    await completerDomaines(prospectsVCard);

    // Base existante + nouveaux contacts : les doublons sont recherchÃ©s sur l'ensemble
    const tousLesProspects = (base ? base.prospects : []).concat(prospectsVCard);
    const prospectsFusionnes = await gererDoublons(tousLesProspects);

    if (!produireBaseProspect(prospectsFusionnes, base ? base.domains : [], fichierSortie)) {
        return;
    }

    console.log("\nImportation terminÃ©e avec succÃ¨s !");
    console.log("Nombre de prospects dans la base d'origine : " + (base ? base.prospects.length : 0));
    console.log("Nombre de contacts vCard lus : " + prospectsVCard.length);
    console.log("Nombre de prospects aprÃ¨s fusion : " + prospectsFusionnes.length);
    console.log("Fichier crÃ©Ã© : " + fichierSortie);
}

// EF03 : dÃ©doublonner un fichier BaseProspect seul
async function dedoublonner(fichierEntree, fichierSortie) {
    if (!fs.existsSync(fichierEntree)) {
        signalerErreur("Fichier introuvable : " + fichierEntree);
        return;
    }

    if (!sortieAutorisee(fichierSortie, [fichierEntree])) {
        return;
    }

    const analyse = analyserFichier(fichierEntree, BaseProspectParser);

    if (analyse === null) {
        return;
    }
    if (analyse.nbErreurs > 0) {
        bilanErreurs(analyse.nbErreurs);
        return;
    }

    const base = analyse.resultat;
    const prospectsFusionnes = await gererDoublons(base.prospects);

    if (!produireBaseProspect(prospectsFusionnes, base.domains, fichierSortie)) {
        return;
    }

    console.log("\nDÃ©doublonnage terminÃ© avec succÃ¨s !");
    console.log("Prospects avant : " + base.prospects.length + " | aprÃ¨s : " + prospectsFusionnes.length);
    console.log("Fichier crÃ©Ã© : " + fichierSortie);
}

// EF02 : exporter les prospects BaseProspect vers un fichier vCard (tous les domaines par dÃ©faut)
function exporterVCard(fichierEntree, fichierSortie, domainesChoisis) {
    if (!fs.existsSync(fichierEntree)) {
        signalerErreur("Fichier introuvable : " + fichierEntree);
        return;
    }

    if (!sortieAutorisee(fichierSortie, [fichierEntree])) {
        return;
    }

    const analyse = analyserFichier(fichierEntree, BaseProspectParser);

    if (analyse === null) {
        return;
    }
    if (analyse.nbErreurs > 0) {
        bilanErreurs(analyse.nbErreurs);
        return;
    }

    const exporteur = new VCardExporter();
    const resultatExport = exporteur.export(
        analyse.resultat.prospects,
        domainesChoisis ? { domains: domainesChoisis } : {}
    );

    afficherMessages("Erreurs d'exportation", resultatExport.errors, true);

    if (resultatExport.content === null) {
        bilanErreurs(resultatExport.errors.length);
        return;
    }

    if (!ecrireFichierSecurise(fichierSortie, resultatExport.content)) {
        return;
    }

    const nombreExportes = (resultatExport.content.match(/BEGIN:VCARD/g) || []).length;

    console.log("\nExportation terminÃ©e avec succÃ¨s !");
    console.log("Domaines exportÃ©s : " + (domainesChoisis ? domainesChoisis.join(", ") : "tous"));
    console.log("Nombre de contacts exportÃ©s : " + nombreExportes);
    console.log("Fichier crÃ©Ã© : " + fichierSortie);
}

// EF04 : statistiques par domaine (tous les domaines ou une sÃ©lection)
function afficherStatistiques(fichier, domainesChoisis, fichierHTML) {
    if (!fs.existsSync(fichier)) {
        signalerErreur("Fichier introuvable : " + fichier);
        return;
    }

    if (!sortieAutorisee(fichierHTML, [fichier])) {
        return;
    }

    const analyse = analyserFichier(fichier, BaseProspectParser);

    if (analyse === null) {
        return;
    }
    if (analyse.nbErreurs > 0) {
        bilanErreurs(analyse.nbErreurs);
        return;
    }

    console.log("\n===== STATISTIQUES PAR DOMAINE =====");

    // Calculer les statistiques pour les domaines demandÃ©s (tous par dÃ©faut)
    const donneesGraphique = calculerStatistiques(
        analyse.resultat.prospects,
        domainesChoisis || domainesValides
    );

    // Afficher les rÃ©sultats dans le terminal
    let total = 0;

    for (let i = 0; i < donneesGraphique.length; i++) {
        const statistique = donneesGraphique[i];

        console.log(statistique.domaine + " : " + statistique.nombre);

        total += statistique.nombre;
    }

    console.log("------------------------------------");
    console.log("Total des prospects : " + total);

    // GÃ©nÃ©rer le graphique Ã  partir des statistiques calculÃ©es
    genererGraphique(donneesGraphique, fichierHTML);
}

function genererGraphique(donnees, fichierHTML) {

    // Conversion des donnÃ©es en format JSON
    const donneesJSON = JSON.stringify(donnees);

    // CrÃ©ation du contenu de la page HTML
    const contenuHTML = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <title>Statistiques des prospects</title>

        <script src="https://cdn.jsdelivr.net/npm/vega@6"></script>
        <script src="https://cdn.jsdelivr.net/npm/vega-lite@6"></script>
        <script src="https://cdn.jsdelivr.net/npm/vega-embed@7"></script>

        <style>
            body {
                font-family: Arial, sans-serif;
                margin: 30px;
                background-color: #ffffff;
            }

            h1 {
                text-align: center;
                margin-bottom: 30px;
            }

            #graphique {
                width: 100%;
            }
        </style>
    </head>

    <body>

        <h1>RÃ©partition des prospects par domaine</h1>

        <div id="graphique"></div>

        <script>

            const donnees = ${donneesJSON};

            const graphique = {
                $schema: "https://vega.github.io/schema/vega-lite/v6.json",

                width: "container",
                height: 550,

                data: {
                    values: donnees
                },

                mark: {
                    type: "bar",
                    color: "#4C78A8"
                },

                encoding: {
                    x: {
                        field: "domaine",
                        type: "nominal",
                        sort: null,
                        axis: {
                            title: "Domaines d'activitÃ©",
                            labelAngle: -35,
                            labelFontSize: 12,
                            labelLimit: 250,
                            labelPadding: 10
                        }
                    },

                    y: {
                        field: "nombre",
                        type: "quantitative",
                        axis: {
                            title: "Nombre de prospects",
                            tickMinStep: 1
                        }
                    },

                    tooltip: [
                        {
                            field: "domaine",
                            type: "nominal",
                            title: "Domaine"
                        },
                        {
                            field: "nombre",
                            type: "quantitative",
                            title: "Nombre de prospects"
                        }
                    ]
                }
            };

            vegaEmbed("#graphique", graphique, {
                actions: true
            });

        </script>

    </body>
    </html>
    `;

    // Enregistrement du fichier HTML
    if (!ecrireFichierSecurise(fichierHTML, contenuHTML)) {
        return false;
    }

    console.log("Graphique crÃ©Ã© : " + fichierHTML);
    return true;
}

// EF05 : chronologie des remarques datÃ©es (tous les prospects, ou une sÃ©lection par domaine / par prospect)
function afficherChronologie(fichier, ordre, domainesChoisis, texteProspect) {
    if (!fs.existsSync(fichier)) {
        signalerErreur("Fichier introuvable : " + fichier);
        return;
    }

    const analyse = analyserFichier(fichier, BaseProspectParser);

    if (analyse === null) {
        return;
    }
    if (analyse.nbErreurs > 0) {
        bilanErreurs(analyse.nbErreurs);
        return;
    }

    // SÃ©lection des prospects
    let prospects = analyse.resultat.prospects;

    if (domainesChoisis) {
        prospects = prospects.filter(function(p) { return domainesChoisis.includes(p.domaine); });
    }

    if (texteProspect) {
        const recherche = texteProspect.toLowerCase();

        prospects = prospects.filter(function(p) {
            return (p.nom + " " + p.prenom + " " + p.entreprise).toLowerCase().includes(recherche);
        });
    }

    if (prospects.length === 0) {
        signalerErreur("Aucun prospect ne correspond aux critÃ¨res de sÃ©lection.");
        return;
    }

    // Extraire les remarques datÃ©es et les trier
    const chronologie = extraireChronologieNotes(prospects, ordre);

    console.log("\n========== CHRONOLOGIE DES PROSPECTS ==========");

    if (chronologie.length === 0) {
        console.log("Aucune remarque datÃ©e n'a Ã©tÃ© trouvÃ©e.");
        console.log("===============================================");
        return;
    }

    if (ordre === "asc") {
        console.log("\nOrdre : du plus ancien au plus rÃ©cent\n");
    } else {
        console.log("\nOrdre : du plus rÃ©cent au plus ancien\n");
    }

    // Afficher chaque Ã©vÃ©nement
    for (const evenement of chronologie) {
        const p = evenement.prospect;

        console.log(evenement.dateFormatee + " | " + p.prenom + " " + p.nom + " (" + p.entreprise + ") | " + p.domaine);
        console.log("    " + evenement.texte);
        console.log("");
    }

    console.log("===============================================");
    console.log("Nombre d'Ã©vÃ©nements : " + chronologie.length);
}

// Fonction principale du programme
async function main() {
    const commande = process.argv[2];
    const reste = process.argv.slice(3);

    if (commande === '--help' || commande === '-h' || commande === undefined) {
        afficherAide();
        rl.close();
        return;
    }

    const OPTIONS = {
        'import-vcard': ['base'],
        'export-vcard': ['domaines'],
        'doublons': [],
        'stats': ['domaines', 'sortie'],
        'chronologie': ['domaines', 'prospect']
    };

    if (!OPTIONS[commande]) {
        erreurUtilisation("Commande inconnue : " + commande);
        rl.close();
        return;
    }

    const analyse = analyserArguments(reste, OPTIONS[commande]);

    if (analyse.erreur) {
        erreurUtilisation(analyse.erreur, commande);
    } else if (analyse.aide) {
        AIDES[commande].forEach(function(ligne) { console.log(ligne); });
    } else {
        const args = analyse.positionnels;
        const listeDomaines = lireListeDomaines(analyse.options.domaines);

        if (listeDomaines.erreur) {
            erreurUtilisation(listeDomaines.erreur, commande);
        } else if (commande === 'import-vcard') {
            if (args.length < 2) {
                erreurUtilisation("Arguments manquants : il faut au moins un fichier vCard et un fichier de sortie.", commande);
            } else {
                await importerVCard(args.slice(0, -1), args[args.length - 1], analyse.options.base);
            }
        } else if (commande === 'export-vcard') {
            if (args.length !== 2) {
                erreurUtilisation("Arguments incorrects : il faut un fichier BaseProspect et un fichier de sortie.", commande);
            } else {
                exporterVCard(args[0], args[1], listeDomaines.domaines);
            }
        } else if (commande === 'doublons') {
            if (args.length !== 2) {
                erreurUtilisation("Arguments incorrects : il faut un fichier BaseProspect et un fichier de sortie.", commande);
            } else {
                await dedoublonner(args[0], args[1]);
            }
        } else if (commande === 'stats') {
            if (args.length !== 1) {
                erreurUtilisation("Arguments incorrects : il faut un fichier BaseProspect.", commande);
            } else {
                afficherStatistiques(args[0], listeDomaines.domaines, analyse.options.sortie || "statistiques.html");
            }
        } else if (commande === 'chronologie') {
            const ordre = args[1] || "asc";

            if (args.length < 1 || args.length > 2) {
                erreurUtilisation("Arguments incorrects : il faut un fichier BaseProspect et, en option, asc ou desc.", commande);
            } else if (ordre !== "asc" && ordre !== "desc") {
                erreurUtilisation("Ordre incorrect : utilisez 'asc' ou 'desc'.", commande);
            } else {
                afficherChronologie(args[0], ordre, listeDomaines.domaines, analyse.options.prospect);
            }
        }
    }

    rl.close();
}

// Lancement du programme
main();
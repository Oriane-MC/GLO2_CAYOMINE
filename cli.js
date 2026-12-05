/*
 * Projet GL02 - RegistreTPE
 * Interface en ligne de commande
 */

// Importation des modules
const fs = require('fs');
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
    fusionnerDoublons
} = require('./prospectManager');

// Liste des domaines autorisés
const domainesValides = [
    'Nettoyage de locaux',
    'Portiques de sécurité',
    'Sécurité électronique',
    'Transport (fret et express)',
    'Travaux et aménagement',
    'Véhicules Utilitaires Légers',
    'Transport',
    'Comptabilité et gestion',
    'Cession et transmission entreprise',
    'Permanence Téléphonique',
    'Recouvrement amiable et judiciaire',
    'Boissons et fontaine à eau',
    'Imprimante Multifonction & Photocopieur'
];

// Création de l'interface pour poser des questions
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

// Fonction pour poser une question à l'utilisateur
function poserQuestion(question) {
    return new Promise(function(resolve) {
        rl.question(question, function(reponse) {
            resolve(reponse.trim());
        });
    });
}

// Fonction pour afficher l'aide
function afficherAide() {
    console.log("\n========== REGISTRETPE ==========");
    console.log("Gestion des prospects\n");

    console.log("Commandes disponibles :");
    console.log("  node cli.js --help");
    console.log("  node cli.js import-vcard contacts.vcf sortie.txt");
    console.log("  node cli.js stats fichier.txt");
    console.log("  node cli.js export-vcard fichier.txt contacts.vcf");

    console.log("\nDescription :");
    console.log("  import-vcard : importer des contacts vCard");
    console.log("  stats        : afficher les statistiques par domaine");
    console.log("  --help       : afficher l'aide");
    console.log("=================================\n");
    console.log("  export-vcard : exporter les contacts vers un fichier vCard");
}

// Fonction pour afficher les erreurs et les avertissements
function afficherMessages(titre, messages) {
    if (messages.length > 0) {
        console.log("\n" + titre);

        for (let i = 0; i < messages.length; i++) {
            console.log("- " + messages[i].message);
        }
    }
}

// Fonction qui demande à l'utilisateur de choisir un domaine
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

// Fonction qui complète les domaines manquants
async function completerDomaines(prospects) {
    for (let i = 0; i < prospects.length; i++) {
        if (!domainesValides.includes(prospects[i].domaine)) {
            console.log("\nDomaine manquant pour : "
                + prospects[i].prenom + " " + prospects[i].nom);

            prospects[i].domaine = await choisirDomaine();
        }
    }
}

// Fonction qui gère les doublons et les conflits
async function gererDoublons(prospects) {
    const resultat = analyserDoublons(prospects);

    console.log("\nNombre de fiches sans doublon : " + resultat.uniques.length);
    console.log("Nombre de groupes de doublons : " + resultat.doublons.length);

    const listeArbitrages = [];

    for (let i = 0; i < resultat.doublons.length; i++) {
        const groupe = resultat.doublons[i];

        console.log("\nGroupe de doublons numéro " + (i + 1));

        for (let j = 0; j < groupe.length; j++) {
            console.log("\nFiche " + (j + 1));
            console.log("Nom : " + groupe[j].nom);
            console.log("Prénom : " + groupe[j].prenom);
            console.log("Entreprise : " + groupe[j].entreprise);
            console.log("Email : " + groupe[j].email);
        }

        // Recherche des champs qui présentent des différences
        const conflits = detecterConflits(groupe);
        const arbitrages = {};

        // Demande à l'utilisateur de choisir les valeurs à conserver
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

    // Fusion des fiches après les arbitrages
    return fusionnerDoublons(
        resultat.uniques,
        resultat.doublons,
        listeArbitrages
    );
}

// Fonction pour importer un fichier vCard
async function importerVCard(fichierEntree, fichierSortie) {
    if (!fs.existsSync(fichierEntree)) {
        console.log("Le fichier vCard est introuvable.");
        return;
    }

    // Lecture du fichier
    const contenu = fs.readFileSync(fichierEntree, 'utf8');

    // Analyse du fichier vCard
    const parseur = new VCardParser(fichierEntree);
    const resultat = parseur.parse(contenu);

    afficherMessages("Avertissements", resultat.warnings);
    afficherMessages("Erreurs", resultat.errors);

    if (resultat.errors.length > 0) {
        console.log("\nL'importation est interrompue à cause des erreurs.");
        return;
    }

    if (resultat.prospects.length === 0) {
        console.log("Aucun prospect trouvé dans le fichier.");
        return;
    }

    // Compléter les domaines manquants
    await completerDomaines(resultat.prospects);

    // Gérer les doublons
    const prospectsFusionnes = await gererDoublons(resultat.prospects);

    // Récupérer les domaines présents dans les prospects
    const domaines = [];

    for (let i = 0; i < prospectsFusionnes.length; i++) {
        const domaine = prospectsFusionnes[i].domaine;

        if (!domaines.includes(domaine)) {
            domaines.push(domaine);
        }
    }

    // Générer le fichier BaseProspect
    const exporteur = new BaseProspectExporter({
        fileName: fichierSortie
    });

    const resultatExport = exporteur.generate(prospectsFusionnes, domaines);

    afficherMessages("Erreurs d'export", resultatExport.errors);

    if (resultatExport.content === null) {
        console.log("Le fichier n'a pas pu être créé.");
        return;
    }

    // Écriture du fichier de sortie
    fs.writeFileSync(fichierSortie, resultatExport.content, 'utf8');

    console.log("\nImportation terminée avec succès !");
    console.log("Nombre de prospects importés : " + resultat.prospects.length);
    console.log("Nombre de prospects après fusion : " + prospectsFusionnes.length);
    console.log("Fichier créé : " + fichierSortie);
}


// Fonction pour exporter les prospects BaseProspect vers un fichier vCard
async function exporterVCard(fichierEntree, fichierSortie) {

    // Vérifier que le fichier source existe
    if (!fs.existsSync(fichierEntree)) {
        console.log("Le fichier BaseProspect est introuvable.");
        return;
    }

    // Éviter d'écraser un fichier déjà existant
    if (fs.existsSync(fichierSortie)) {
        console.log("Le fichier de sortie existe déjà. Choisissez un autre nom.");
        return;
    }

    // Lire le fichier BaseProspect
    const contenu = fs.readFileSync(fichierEntree, 'utf8');

    // Vérifier la conformité du fichier
    const parseur = new BaseProspectParser(fichierEntree);
    const resultat = parseur.parse(contenu);

    afficherMessages("Avertissements", resultat.warnings);
    afficherMessages("Erreurs", resultat.errors);

    if (resultat.errors.length > 0) {
        console.log("\nL'exportation est interrompue : le fichier contient des erreurs.");
        return;
    }

    if (resultat.prospects.length === 0) {
        console.log("Aucun prospect disponible pour l'exportation.");
        return;
    }

    // Récupérer les domaines présents dans le fichier
    const domainesDisponibles = resultat.domains;

    if (domainesDisponibles.length === 0) {
        console.log("Aucun domaine disponible pour l'exportation.");
        return;
    }

    // Demander à l'utilisateur de choisir un domaine
    console.log("\nDomaines disponibles dans le fichier :");

    for (let i = 0; i < domainesDisponibles.length; i++) {
        console.log((i + 1) + ". " + domainesDisponibles[i]);
    }

    let choix = 0;

    while (!Number.isInteger(choix) ||
           choix < 1 ||
           choix > domainesDisponibles.length) {

        const reponse = await poserQuestion("Choisissez le domaine à exporter : ");
        choix = Number(reponse);

        if (!Number.isInteger(choix) ||
            choix < 1 ||
            choix > domainesDisponibles.length) {
            console.log("Choix incorrect. Veuillez recommencer.");
        }
    }

    const domaineChoisi = domainesDisponibles[choix - 1];

    // Préparer l'exportation des prospects du domaine choisi
    const exporteur = new VCardExporter();

    const resultatExport = exporteur.export(
        resultat.prospects,
        { domains: [domaineChoisi] }
    );

    afficherMessages("Erreurs d'exportation", resultatExport.errors);

    if (resultatExport.content === null) {
        console.log("Le fichier vCard n'a pas pu être généré.");
        return;
    }

    // Écrire le fichier vCard sans modifier le fichier source
    fs.writeFileSync(fichierSortie, resultatExport.content, 'utf8');

    const nombreExportes = resultat.prospects.filter(function(prospect) {
        return prospect.domaine === domaineChoisi;
    }).length;

    console.log("\nExportation terminée avec succès !");
    console.log("Domaine exporté : " + domaineChoisi);
    console.log("Nombre de contacts exportés : " + nombreExportes);
    console.log("Fichier créé : " + fichierSortie);
}

// Fonction pour exporter les prospects BaseProspect vers un fichier vCard
async function exporterVCard(fichierEntree, fichierSortie) {

    // Vérifier que le fichier source existe
    if (!fs.existsSync(fichierEntree)) {
        console.log("Le fichier BaseProspect est introuvable.");
        return;
    }

    // Éviter d'écraser un fichier déjà existant
    if (fs.existsSync(fichierSortie)) {
        console.log("Le fichier de sortie existe déjà. Choisissez un autre nom.");
        return;
    }

    // Lire le fichier BaseProspect
    const contenu = fs.readFileSync(fichierEntree, 'utf8');

    // Vérifier la conformité du fichier
    const parseur = new BaseProspectParser(fichierEntree);
    const resultat = parseur.parse(contenu);

    afficherMessages("Avertissements", resultat.warnings);
    afficherMessages("Erreurs", resultat.errors);

    if (resultat.errors.length > 0) {
        console.log("\nL'exportation est interrompue : le fichier contient des erreurs.");
        return;
    }

    if (resultat.prospects.length === 0) {
        console.log("Aucun prospect disponible pour l'exportation.");
        return;
    }

    // Récupérer les domaines présents dans le fichier
    const domainesDisponibles = resultat.domains;

    if (domainesDisponibles.length === 0) {
        console.log("Aucun domaine disponible pour l'exportation.");
        return;
    }

    // Demander à l'utilisateur de choisir un domaine
    console.log("\nDomaines disponibles dans le fichier :");

    for (let i = 0; i < domainesDisponibles.length; i++) {
        console.log((i + 1) + ". " + domainesDisponibles[i]);
    }

    let choix = 0;

    while (!Number.isInteger(choix) ||
           choix < 1 ||
           choix > domainesDisponibles.length) {

        const reponse = await poserQuestion("Choisissez le domaine à exporter : ");
        choix = Number(reponse);

        if (!Number.isInteger(choix) ||
            choix < 1 ||
            choix > domainesDisponibles.length) {
            console.log("Choix incorrect. Veuillez recommencer.");
        }
    }

    const domaineChoisi = domainesDisponibles[choix - 1];

    // Préparer l'exportation des prospects du domaine choisi
    const exporteur = new VCardExporter();

    const resultatExport = exporteur.export(
        resultat.prospects,
        { domains: [domaineChoisi] }
    );

    afficherMessages("Erreurs d'exportation", resultatExport.errors);

    if (resultatExport.content === null) {
        console.log("Le fichier vCard n'a pas pu être généré.");
        return;
    }

    // Écrire le fichier vCard sans modifier le fichier source
    fs.writeFileSync(fichierSortie, resultatExport.content, 'utf8');

    const nombreExportes = resultat.prospects.filter(function(prospect) {
        return prospect.domaine === domaineChoisi;
    }).length;

    console.log("\nExportation terminée avec succès !");
    console.log("Domaine exporté : " + domaineChoisi);
    console.log("Nombre de contacts exportés : " + nombreExportes);
    console.log("Fichier créé : " + fichierSortie);
}

// Fonction pour exporter les prospects BaseProspect vers un fichier vCard
async function exporterVCard(fichierEntree, fichierSortie) {

    // Vérifier que le fichier source existe
    if (!fs.existsSync(fichierEntree)) {
        console.log("Le fichier BaseProspect est introuvable.");
        return;
    }

    // Éviter d'écraser un fichier déjà existant
    if (fs.existsSync(fichierSortie)) {
        console.log("Le fichier de sortie existe déjà. Choisissez un autre nom.");
        return;
    }

    // Lire le fichier BaseProspect
    const contenu = fs.readFileSync(fichierEntree, 'utf8');

    // Vérifier la conformité du fichier
    const parseur = new BaseProspectParser(fichierEntree);
    const resultat = parseur.parse(contenu);

    afficherMessages("Avertissements", resultat.warnings);
    afficherMessages("Erreurs", resultat.errors);

    if (resultat.errors.length > 0) {
        console.log("\nL'exportation est interrompue : le fichier contient des erreurs.");
        return;
    }

    if (resultat.prospects.length === 0) {
        console.log("Aucun prospect disponible pour l'exportation.");
        return;
    }

    // Récupérer les domaines présents dans le fichier
    const domainesDisponibles = resultat.domains;

    if (domainesDisponibles.length === 0) {
        console.log("Aucun domaine disponible pour l'exportation.");
        return;
    }

    // Demander à l'utilisateur de choisir un domaine
    console.log("\nDomaines disponibles dans le fichier :");

    for (let i = 0; i < domainesDisponibles.length; i++) {
        console.log((i + 1) + ". " + domainesDisponibles[i]);
    }

    let choix = 0;

    while (!Number.isInteger(choix) ||
           choix < 1 ||
           choix > domainesDisponibles.length) {

        const reponse = await poserQuestion("Choisissez le domaine à exporter : ");
        choix = Number(reponse);

        if (!Number.isInteger(choix) ||
            choix < 1 ||
            choix > domainesDisponibles.length) {
            console.log("Choix incorrect. Veuillez recommencer.");
        }
    }

    const domaineChoisi = domainesDisponibles[choix - 1];

    // Préparer l'exportation des prospects du domaine choisi
    const exporteur = new VCardExporter();

    const resultatExport = exporteur.export(
        resultat.prospects,
        { domains: [domaineChoisi] }
    );

    afficherMessages("Erreurs d'exportation", resultatExport.errors);

    if (resultatExport.content === null) {
        console.log("Le fichier vCard n'a pas pu être généré.");
        return;
    }

    // Écrire le fichier vCard sans modifier le fichier source
    fs.writeFileSync(fichierSortie, resultatExport.content, 'utf8');

    const nombreExportes = resultat.prospects.filter(function(prospect) {
        return prospect.domaine === domaineChoisi;
    }).length;

    console.log("\nExportation terminée avec succès !");
    console.log("Domaine exporté : " + domaineChoisi);
    console.log("Nombre de contacts exportés : " + nombreExportes);
    console.log("Fichier créé : " + fichierSortie);
}



// Fonction pour afficher les statistiques par domaine
function afficherStatistiques(fichier) {
    if (!fs.existsSync(fichier)) {
        console.log("Le fichier BaseProspect est introuvable.");
        return;
    }

    // Lecture du fichier BaseProspect
    const contenu = fs.readFileSync(fichier, 'utf8');

    // Analyse du fichier
    const parseur = new BaseProspectParser(fichier);
    const resultat = parseur.parse(contenu);

    afficherMessages("Avertissements", resultat.warnings);
    afficherMessages("Erreurs", resultat.errors);

    if (resultat.errors.length > 0) {
        console.log("Impossible d'afficher les statistiques.");
        return;
    }

    
console.log("\n===== STATISTIQUES PAR DOMAINE =====");

// Calculer les statistiques pour les 13 domaines
const donneesGraphique = calculerStatistiques(
    resultat.prospects,
    domainesValides
);

// Afficher les résultats dans le terminal
let total = 0;

for (let i = 0; i < donneesGraphique.length; i++) {
    const statistique = donneesGraphique[i];

    console.log(statistique.domaine + " : " + statistique.nombre);

    total += statistique.nombre;
}

console.log("------------------------------------");
console.log("Total des prospects : " + total);

// Générer le graphique à partir des statistiques calculées
genererGraphique(donneesGraphique);


    console.log("------------------------------------");
    console.log("Total des prospects : " + total);

    // Générer le graphique
    genererGraphique(donneesGraphique);
}



function genererGraphique(donnees) {

    // Conversion des données en format JSON
    const donneesJSON = JSON.stringify(donnees);

    // Création du contenu de la page HTML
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

        <h1>Répartition des prospects par domaine</h1>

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
                            title: "Domaines d'activité",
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
    fs.writeFileSync("statistiques.html", contenuHTML, "utf8");

    console.log("Graphique créé : statistiques.html");
}


// Fonction principale du programme
async function main() {
    const argumentsCommande = process.argv;
    const commande = argumentsCommande[2];

    if (commande === '--help' || commande === '-h' || commande === undefined) {
        afficherAide();
    }

    else if (commande === 'import-vcard') {
        const fichierEntree = argumentsCommande[3];
        const fichierSortie = argumentsCommande[4];

        if (fichierEntree === undefined || fichierSortie === undefined) {
            console.log("Utilisation : node cli.js import-vcard contacts.vcf sortie.txt");
        } else {
            await importerVCard(fichierEntree, fichierSortie);
        }
    }

    else if (commande === 'stats') {
        const fichier = argumentsCommande[3];

        if (fichier === undefined) {
            console.log("Utilisation : node cli.js stats fichier.txt");
        } else {
            afficherStatistiques(fichier);
        }
    }

    else if (commande === 'export-vcard') {
        const fichierEntree = argumentsCommande[3];
        const fichierSortie = argumentsCommande[4];

        if (fichierEntree === undefined || fichierSortie === undefined) {
            console.log("Utilisation : node cli.js export-vcard fichier.txt contacts.vcf");
        } else {
            await exporterVCard(fichierEntree, fichierSortie);
        }
    }

     else {
        console.log("Commande inconnue : " + commande);
        console.log("Utilisez node cli.js --help pour afficher l'aide.");
    }

    rl.close();
}

// Lancement du programme
main();

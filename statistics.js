/**
 * Calcule le nombre de prospects pour chaque domaine.
 *
 * @param {Array<Object>} prospects - Liste des prospects.
 * @param {Array<string>} domaines - Liste des domaines à analyser.
 * @returns {Array<Object>} Résultats des statistiques.
 */
function calculerStatistiques(prospects, domaines) {

    // Vérification des paramètres
    if (!Array.isArray(prospects)) {
        throw new TypeError(
            "La liste des prospects doit être un tableau."
        );
    }

    if (!Array.isArray(domaines)) {
        throw new TypeError(
            "La liste des domaines doit être un tableau."
        );
    }

    // Calcul du nombre de prospects pour chaque domaine
    return domaines.map(function(domaine) {

        const nombre = prospects.filter(function(prospect) {
            return prospect && prospect.domaine === domaine;
        }).length;

        return {
            domaine: domaine,
            nombre: nombre
        };
    });
}

// Exportation de la fonction
module.exports = {
    calculerStatistiques
};

const prospect = require('./prospect');

const VALID_DOMAINS = [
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

// Initialise l'analyseur avec le nom du fichier et les listes de résultats / erreurs
const baseProspectParser = function(fileName) {
	this.fileName = fileName || 'BaseProspect';
	this.prospects = [];
	this.errors = [];
	this.warnings = [];
};

// Découpe le texte en lignes et garde le numéro de ligne (sans compter les retours à la ligne)
baseProspectParser.prototype.tokenizeLines = function(data) {
	const separator = /(\r?\n)/;
    let parts = data.split(separator);
    const lines = [];
	let lineNumber = 1;

	for (let i = 0; i < parts.length; i++) {
		const part = parts[i];
		if (!part.match(separator)) {
			lines.push({
				lineNumber: lineNumber,
				text: part
			});
			lineNumber++;
		}
	}

	return lines;
};

// Point d'entrée : découpe le texte en lignes puis applique la règle ABNF "baseprospect"
baseProspectParser.prototype.parse = function(data) {
	const lines = this.tokenizeLines(data);
	if (this.showTokenize) {
		console.log(lines);
	}
	this.baseprospect(lines);
};



// Enregistre une erreur bloquante avec le fichier et la ligne concernée
baseProspectParser.prototype.addError = function(lineNumber, message) {
	this.errors.push({
		file: this.fileName,
		line: lineNumber,
		message: message
	});
};

// Enregistre un avertissement avec fichier et ligne concernée
baseProspectParser.prototype.addWarning = function(lineNumber, message) {
	this.warnings.push({
		file: this.fileName,
		line: lineNumber,
		message: message
	});
};

// Vérifie si le nom du domaine fait partie des domaines autorisés par l'ABNF
baseProspectParser.prototype.isValidDomain = function(domainName) {
	return VALID_DOMAINS.includes(domainName);
};


// Règle ABNF : baseprospect = 1*bloc-domaine fin
baseProspectParser.prototype.baseprospect = function(input) {
	let hasDomain = false;

	while (input.length > 0 && input[0] !== 'END') {
		if (this.blocDomaine(input)) {
			hasDomain = true;
		} else {
			break;
		}
	}

	if (!hasDomain) {
		this.addError(1, 'Règle baseprospect : au moins un bloc-domaine est attendu');
	}

	this.expect('END', input);
};

// Règle ABNF : bloc-domaine = entete-domaine *prospect
baseProspectParser.prototype.blocDomaine = function(input) {
	if (!this.enteteDomaine(input)) {
		return false;
	}

	while (input.length > 0 && !input[0].startsWith('### Domaine : ') && input[0] !== 'END') {
		if (!this.prospect(input)) {
			break;
		}
	}

	return true;
};

// Règle ABNF : entete-domaine = "###" SP "Domaine" SEP domaine NL
baseProspectParser.prototype.enteteDomaine = function(input) {
	const prefix = '### Domaine : ';
	if (input.length === 0 || !input[0].startsWith(prefix)) {
		return false;
	}

	const current = this.next(input);
	const domainName = current.slice(prefix.length);

	if (!this.isValidDomain(domainName)) {
		this.addError(0, `Domaine invalide : "${domainName}"`);
	}

	return true;
};

// Règle ABNF : prospect      = champ-nom 
//                              champ-prenom 
//                              champ-entreprise 
//                              champ-fonction 
//                              champ-email 
//                              champ-tel1 
//                              [champ-tel2] 
//                              champ-remarque
baseProspectParser.prototype.prospect = function(input) {
    // Vérifie d'abord si la ligne courante démarre bien un prospect (avec "Nom : ")
	// Si ce n'est pas le cas, on renvoie false pour arrêter la boucle des prospects de ce bloc
	if (!this.champNom(input)) {
		return false;
	}

	// On ne met pas de "return false" dessus afin de signaler l'erreur éventuelle mais on continue de lire
	this.champPrenom(input);
	this.champEntreprise(input);
	this.champFonction(input);
	this.champEmail(input);
	this.champTel1(input);

	if (input.length > 0 && input[0].startsWith('Téléphone2 : ')) {
		this.champTel2(input);
	}

	this.champRemarque(input);
	return true;
};

// Règle ABNF : champ-nom = "Nom" SEP texte NL
baseProspectParser.prototype.champNom = function(input) {
	const prefix = 'Nom : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(0, `Champ Nom invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-prenom = "Pr" e-aigu "nom" SEP texte NL
baseProspectParser.prototype.champPrenom = function(input) {
	const prefix = 'Prénom : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Prénom manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(0, `Champ Prénom invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-entreprise = "Entreprise" SEP texte NL
baseProspectParser.prototype.champEntreprise = function(input) {
	const prefix = 'Entreprise : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Entreprise manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(0, `Champ Entreprise invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-fonction = "Fonction" SEP texte NL
baseProspectParser.prototype.champFonction = function(input) {
	const prefix = 'Fonction : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Fonction manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(0, `Champ Fonction invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-email = "Email" SEP email NL
baseProspectParser.prototype.champEmail = function(input) {
	const prefix = 'Email : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Email manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidEmail(value)) {
		this.addError(0, `Champ Email invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-tel1 = "T" e-aigu "l" e-aigu "phone1" SEP telephone NL
baseProspectParser.prototype.champTel1 = function(input) {
	const prefix = 'Téléphone1 : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Téléphone1 manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (!this.isValidTelephone(value)) {
		this.addError(0, `Champ Téléphone1 invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-tel2 = label-tel "2" SP ":" [SP [telephone]] NL
baseProspectParser.prototype.champTel2 = function(input) {
	const prefix = 'Téléphone2 : ';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Téléphone2 manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.slice(prefix.length);

	if (value.length > 0 && !this.isValidTelephone(value)) {
		this.addError(0, `Champ Téléphone2 invalide : "${value}"`);
	}

	return true;
};

// Règle ABNF : champ-remarque = "Remarque" SP ":" [SP [remarque]] NL
baseProspectParser.prototype.champRemarque = function(input) {
	const prefix = 'Remarque :';

	if (input.length === 0 || !input[0].startsWith(prefix)) {
		this.addError(0, 'Champ Remarque manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	let value = parts.slice(prefix.length);
    
    if (value.length>0) { 
        value = value.trim(); // Supprime les espaces en début et fin de remarque
	    if (!this.isValidRemarque(value)) {
		    this.addError(0, `Champ Remarque invalide : "${value}"`);
	    }
    } 

	return true;
};

module.exports = baseProspectParser;
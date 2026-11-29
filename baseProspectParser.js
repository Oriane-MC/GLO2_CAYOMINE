const Prospect = require('./prospect');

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
	this.domains = [];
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
	this.prospects = [];
	this.errors = [];
	this.warnings = [];
	this.domains = [];

	if (data.charCodeAt(0) === 0xFEFF) {
		data = data.slice(1);
	}

	const lines = this.tokenizeLines(data);
	this.lastLineNumber = lines[lines.length - 1].lineNumber;
	this.baseprospect(lines);

	return {
		errors: this.errors,
		warnings: this.warnings,
		prospects: this.prospects,
		domains: this.domains
	};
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

baseProspectParser.prototype.next = function(input) { 
	return input.shift(); 
};

// Ligne qui n'a pas sa place dans la grammaire : on la signale puis on la saute
baseProspectParser.prototype.skipUnexpectedLine = function(input) {
	const line = this.next(input);
	// La toute dernière "ligne" vide (après le dernier saut de ligne) n'est pas une vraie ligne
	if (input.length === 0 && line.text === '') {
		return;
	}
	this.addError(line.lineNumber, `Ligne inattendue : "${line.text}"`);
};

// Règle ABNF : baseprospect = 1*bloc-domaine fin
baseProspectParser.prototype.baseprospect = function(input) {
	let hasDomain = false;

	while (input.length > 0 && input[0].text !== 'END') {
		if (this.blocDomaine(input)) {
			hasDomain = true;
		} else {
			this.skipUnexpectedLine(input);
		}
	}

	if (!hasDomain) {
		this.addError(1, 'Règle baseprospect : au moins un bloc-domaine est attendu');
	}

	this.fin(input);
};

// Règle ABNF : fin = "END" [NL]
baseProspectParser.prototype.fin = function(input) {
	if (input.length === 0 || input[0].text !== 'END') {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Règle fin : mot-clé "END" attendu en fin de fichier');
		return false;
	}

	this.next(input);

	if (input.length === 1 && input[0].text === '') {
		this.next(input);
	}

	if (input.length > 0) {
		this.addError(input[0].lineNumber, 'Règle fin : contenu inattendu après "END"');
		return false;
	}

	return true;
};

// Règle ABNF : bloc-domaine = entete-domaine *prospect
baseProspectParser.prototype.blocDomaine = function(input) {
	const domainName = this.enteteDomaine(input);
	if (domainName === false) {
		return false;
	}

	// Mémorise le domaine (même s'il n'a aucun prospect) pour pouvoir le réécrire à l'identique
	if (domainName !== null) {
		this.domains.push(domainName);
	}
	
	while (input.length > 0 && !input[0].text.startsWith('### Domaine : ') && input[0].text !== 'END') {
		if (!this.prospect(input,domainName)) {
			this.skipUnexpectedLine(input);
		}
	}

	return true;
};

// Règle ABNF : entete-domaine = "###" SP "Domaine" SEP domaine NL
baseProspectParser.prototype.enteteDomaine = function(input) {
	const prefix = '### Domaine : ';
	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		return false;
	}

	const current = this.next(input);
	const domainName = current.text.slice(prefix.length);

	if (!this.isValidDomain(domainName)) {
		this.addError(current.lineNumber, `Domaine invalide : "${domainName}"`);
		return null;
	}

	return domainName;
};

// Règle ABNF : prospect      = champ-nom 
//                              champ-prenom 
//                              champ-entreprise 
//                              champ-fonction 
//                              champ-email 
//                              champ-tel1 
//                              [champ-tel2] 
//                              champ-remarque
baseProspectParser.prototype.prospect = function(input, domainName) {
	if (input.length === 0 || !input[0].text.startsWith('Nom : ')) {
		return false;
	}
	const nom = this.champNom(input);

	const prenom = this.champPrenom(input);
	const entreprise = this.champEntreprise(input);
	const fonction = this.champFonction(input);
	const email = this.champEmail(input);
	const tel1 = this.champTel1(input);

	let tel2 = '';
	if (input.length > 0 && input[0].text.startsWith('Téléphone2 :')) {
		tel2 = this.champTel2(input);
	}

	const remarque = this.champRemarque(input);

	const isProspectValid =
		domainName !== null &&
		nom !== false &&
		prenom !== false &&
		entreprise !== false &&
		fonction !== false &&
		email !== false &&
		tel1 !== false &&
		tel2 !== false &&
		remarque !== false;

	if (isProspectValid) {
		this.prospects.push(new Prospect(
			domainName,
			nom,
			prenom,
			entreprise,
			fonction,
			email,
			tel1,
			tel2,
			remarque
		));
	}

	return true;
};

// Règle ABNF : champ-nom = "Nom" SEP texte NL
baseProspectParser.prototype.champNom = function(input) {
	const prefix = 'Nom : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(parts.lineNumber, `Champ Nom invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-prenom = "Pr" e-aigu "nom" SEP texte NL
baseProspectParser.prototype.champPrenom = function(input) {
	const prefix = 'Prénom : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Prénom manquant ou mal étiqueté');
		if (input.length > 0) {
			this.next(input);
		}
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(parts.lineNumber, `Champ Prénom invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-entreprise = "Entreprise" SEP texte NL
baseProspectParser.prototype.champEntreprise = function(input) {
	const prefix = 'Entreprise : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Entreprise manquant ou mal étiqueté');
		if (input.length > 0) {
			this.next(input);
		}
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(parts.lineNumber, `Champ Entreprise invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-fonction = "Fonction" SEP texte NL
baseProspectParser.prototype.champFonction = function(input) {
	const prefix = 'Fonction : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Fonction manquant ou mal étiqueté');
		if (input.length > 0) {
			this.next(input);
		}
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidTexte(value)) {
		this.addError(parts.lineNumber, `Champ Fonction invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-email = "Email" SEP email NL
baseProspectParser.prototype.champEmail = function(input) {
	const prefix = 'Email : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Email manquant ou mal étiqueté');
		if (input.length > 0) {
			this.next(input);
		}
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidEmail(value)) {
		this.addError(parts.lineNumber, `Champ Email invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-tel1 = "T" e-aigu "l" e-aigu "phone1" SEP telephone NL
baseProspectParser.prototype.champTel1 = function(input) {
	const prefix = 'Téléphone1 : ';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Téléphone1 manquant ou mal étiqueté');
		if (input.length > 0) {
			this.next(input);
		}
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (!this.isValidTelephone(value)) {
		this.addError(parts.lineNumber, `Champ Téléphone1 invalide : "${value}"`);
		return false;
	}

	return value;
};

// Règle ABNF : champ-tel2 = label-tel "2" SP ":" [SP [telephone]] NL
baseProspectParser.prototype.champTel2 = function(input) {
	const prefix = 'Téléphone2 :';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Téléphone2 manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (value === '' || value === ' ') {
		return '';
	}

	if (value[0] !== ' ' || !this.isValidTelephone(value.slice(1))) {
		this.addError(parts.lineNumber, `Champ Téléphone2 invalide : "${value}"`);
		return false;
	}
	return value.slice(1);
};

// Règle ABNF : champ-remarque = "Remarque" SP ":" [SP [remarque]] NL
baseProspectParser.prototype.champRemarque = function(input) {
	const prefix = 'Remarque :';

	if (input.length === 0 || !input[0].text.startsWith(prefix)) {
		const line = input.length > 0 ? input[0].lineNumber : this.lastLineNumber;
		this.addError(line, 'Champ Remarque manquant ou mal étiqueté');
		return false;
	}

	const parts = this.next(input);
	const value = parts.text.slice(prefix.length);

	if (value === '' || value === ' ') {
		return '';
	}

	if (value[0] !== ' ' || !this.isValidRemarque(value.slice(1), parts.lineNumber)) {
		this.addError(parts.lineNumber, `Champ Remarque invalide : "${value}"`);
		return false;
	}
	return value.slice(1);
};

// Règle ABNF :
// email = partie-locale "@" domaine-mail
// partie-locale = 1*car-local *("." 1*car-local)
// car-local = ALPHA / DIGIT / "_" / "-" / "+"
// domaine-mail = label-dns 1*("." label-dns)
// label-dns = (ALPHA / DIGIT) *(ALPHA / DIGIT / "-")
baseProspectParser.prototype.isValidEmail = function(value) {
	if (typeof value !== 'string') {
		return false;
	}

	const parts = value.split('@');
	if (parts.length !== 2) {
		return false;
	}

	const [localPart, domainMail] = parts;
	const localSegments = localPart.split('.');
	if (localSegments.length === 0) {
		return false;
	}

	let matched;
	for (const seg of localSegments) {
		if (!(matched = seg.match(/^[A-Za-z0-9\_\-+]+$/))) {
			return false;
		}
	}

	const labelsDns = domainMail.split('.');
	if (labelsDns.length < 2) {
		return false;
	}
	for (const label of labelsDns) {
		if (!(matched = label.match(/^[A-Za-z0-9][A-Za-z0-9\-]*$/))) {
			return false;
		}
	}

	return true;
};

// Règle ABNF : telephone = "0" 9DIGIT
baseProspectParser.prototype.isValidTelephone = function(value) {
	if (typeof value !== 'string') {
		return false;
	}

	const matched = value.match(/^0[0-9]{9}$/);
	return matched !== null;
};

// Règle ABNF :
// remarque = note *(";" *SP note)
// note = date SP ("-" / ":") SP texte-note
// date = jour "/" mois "/" annee
// jour = "0" %x31-39 / %x31-32 DIGIT / "3" %x30-31
// mois = "0" %x31-39 / "1" %x30-32
// annee = 2DIGIT
// texte-note = car-note *(car-note / SP)
// car-note = %x21-3A / %x3C-7E / utf8-non-ascii
baseProspectParser.prototype.isValidRemarque = function(value, lineNumber) {
	if (typeof value !== 'string') {
		return false;
	}

	//si remarque vide 
	if (value.length === 0) {
		return true;
	}

	const notes = value.split(';');
	for (let i = 0; i < notes.length; i++) {
		let note = notes[i];

		// Supprime les possibles espaces au debut uniquement sur les notes suivant un ";" (i > 0)
		if (i > 0) {
			note = note.replace(/^ +/, '');
		}

		let matched;
		if (!(matched = note.match(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/([0-9]{2}) [-:] (.+)$/))) {
			return false;
		}
		
		if (typeof lineNumber === 'number' && !this.isRealDateYY(matched[1], matched[2], matched[3])) {
			this.addWarning(lineNumber,`Date impossible dans la remarque : "${matched[1]}/${matched[2]}/${matched[3]}"`);
		}

		const texteNote = matched[4];
		if (texteNote[0] === ' ') {
			return false;
		}
		let hasNonSpace = false;
		for (const ch of texteNote) {
			if (ch === ' ') {
				continue;
			}
			const code = ch.codePointAt(0);
			const isAllowed = (code >= 0x21 && code <= 0x3A) || (code >= 0x3C && code <= 0x7E) || (code >= 0xA0 && code <= 0xD7FF) || (code >= 0xE000 && code <= 0x10FFFF);
			if (!isAllowed) {
				return false;
			}
			hasNonSpace = true;
		}

		if (!hasNonSpace) {
			return false;
		}
	}

	return true;
};

baseProspectParser.prototype.isRealDateYY = function(dayStr, monthStr, yearStr) {
	const day = Number(dayStr);
	const month = Number(monthStr);
	const year = 2000 + Number(yearStr);

	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	);
};

// Règle ABNF :
// texte = car-texte *(car-texte / SP)
// car-texte = %x21-7E / %xA0-D7FF / %xE000-10FFFF
baseProspectParser.prototype.isValidTexte = function(value) {
	if (typeof value !== 'string' || value.length === 0 || value[0] === ' ') {
		return false;
	}

	let hasCharTexte = false;

	for (const ch of value) {
		const code = ch.codePointAt(0);
		if (code === 0x20) {
			continue;
		}
		const isCarTexte = (code >= 0x21 && code <= 0x7E) || (code >= 0xA0 && code <= 0xD7FF) || (code >= 0xE000 && code <= 0x10FFFF);
		if (!isCarTexte) {
			return false;
		}
		hasCharTexte = true;
	}

	return hasCharTexte;
};

module.exports = baseProspectParser;
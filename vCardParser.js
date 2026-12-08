const ICAL = require('ical.js');
const Prospect = require('./prospect');
const normalizePhone = require('./phoneNormalizer');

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

function VCardParser(fileName) {
	this.fileName = fileName || 'contact.vcf';
	this.errors = [];
	this.warnings = [];
	this.prospects = [];
}

// Lit un texte vCard (.vcf) avec ical.js et retourne les prospects
VCardParser.prototype.parse = function(rawText) {
	this.errors = [];
	this.warnings = [];
	this.prospects = [];

    if (typeof rawText !== 'string' || rawText.trim() === '') {
		this.addError(1, 'Fichier vCard vide ou invalide.');
		return {
			errors: this.errors,
			warnings: this.warnings,
			prospects: this.prospects
		};
	}

	let jcalData;
	try {
		jcalData = ICAL.parse(rawText);
	} catch (err) {
		// ical.js ne donne pas de numéro de ligne : on retrouve la ligne fautive grâce au texte entre guillemets du message
		let line = 1;
		const m = err.message.match(/"([^"]+)"\s*$/);
		if (m) {
			const idx = rawText.split(/\r?\n/).findIndex(l => l.includes(m[1]));
			if (idx >= 0) {
				line = idx + 1;
			}
		}
		this.addError(line, `Erreur de syntaxe vCard : ${err.message}`);
		return {
			errors: this.errors,
			warnings: this.warnings,
			prospects: this.prospects
		};
	}

	// ICAL.parse renvoie un vCard (['vcard', ...]) OU un tableau de vCards si le fichier en contient plusieurs
	const jcards = Array.isArray(jcalData[0]) ? jcalData : [jcalData];
	const vcards = jcards.map(j => new ICAL.Component(j)).filter(c => c.name === 'vcard');

    // Lignes physiques (avant dépliage) des BEGIN:VCARD, pour les numéros de ligne des erreurs (ENF06)
	const beginLines = [];
	rawText.split(/\r?\n/).forEach((l, idx) => {
		if (/^BEGIN:VCARD\s*$/i.test(l)) {
			beginLines.push(idx + 1);
		}
	});

	if (vcards.length === 0) {
		this.addError(1, 'Aucun bloc VCARD trouvé dans le fichier.');
		return {
			errors: this.errors,
			warnings: this.warnings,
			prospects: this.prospects
		};
	}

	for (let i = 0; i < vcards.length; i++) {
		const card = vcards[i];
        const lineNumber = beginLines[i] || i + 1; // ligne physique du BEGIN:VCARD de la fiche

		const n = card.getFirstPropertyValue('n');
		const nom = Array.isArray(n) ? (n[0] || '').trim() : '';
        if (!nom) {
	        this.addError(lineNumber, 'Nom absent ou vide sur la fiche vCard.');
        }

        const prenom = Array.isArray(n) ? (n[1] || '').trim() : '';
        if (!prenom) {
	        this.addError(lineNumber, 'Prénom absent ou vide sur la fiche vCard.');
        }
		
		const org = card.getFirstPropertyValue('org');
		const entreprise = Array.isArray(org) ? (org[0] || '').trim() : (org || '').trim();
        if (!entreprise) {
			this.addError(lineNumber, 'Propriété ORG absente ou vide : entreprise non renseignée.');
		}

		const fonction = (card.getFirstPropertyValue('title') || '').trim();
        if (!fonction) {
			this.addError(lineNumber, 'Propriété TITLE absente ou vide : fonction non renseignée.');
		}

		const email = (card.getFirstPropertyValue('email') || '').trim();
        if (!email) {
			this.addError(lineNumber, 'Propriété EMAIL absente ou vide.');
		}

		const remarque = (card.getFirstPropertyValue('note') || '').replace(/\s*[\r\n]+\s*/g, ' ').trim();

        // CATEGORIES peut contenir plusieurs valeurs : on garde la première qui est un domaine valide
		const cats = card.getAllProperties('categories').flatMap(p => p.getValues().map(c => String(c).trim()));
		const domaine = cats.find(c => VALID_DOMAINS.includes(c)) || '';
		if (!domaine) {
			this.addWarning(lineNumber, cats.length === 0 ? 'Propriété CATEGORIES absente : domaine à choisir.' : 'Aucun domaine valide dans CATEGORIES ("' + cats.join(', ') + '") : domaine à choisir.');
		}

        const telProps = card.getAllProperties('tel') || [];
		const tels = [];
		for (let j = 0; j < telProps.length; j++) {
			const rawTel = telProps[j].getFirstValue();
			const norm = normalizePhone(rawTel);
			if (norm !== null) {
				tels.push(norm);
			} else if (rawTel) {
				this.addWarning(lineNumber, 'Numéro de téléphone ignoré ou invalide : "' + rawTel + '".');
			}
		}

        if (tels.length === 0) {
			this.addError(lineNumber, 'Aucun numéro de téléphone français exploitable (Téléphone1 obligatoire).');
		}
		if (tels.length > 2) {
			this.addWarning(lineNumber, 'Plus de 2 numéros : seuls les 2 premiers sont conservés.');
		}

		this.prospects.push(
			new Prospect(
				domaine,
				nom,
				prenom,
				entreprise,
				fonction,
				email,
				tels[0] || '',
				tels[1] || '',
				remarque
			)
		);
	}

	return {
		errors: this.errors,
		warnings: this.warnings,
		prospects: this.prospects
	};
};

VCardParser.prototype.addError = function(lineNumber, message) {
	this.errors.push({
		file: this.fileName,
		line: lineNumber,
		message: message
	});
};

VCardParser.prototype.addWarning = function(lineNumber, message) {
	this.warnings.push({
		file: this.fileName,
		line: lineNumber,
		message: message
	});
};

module.exports = VCardParser;
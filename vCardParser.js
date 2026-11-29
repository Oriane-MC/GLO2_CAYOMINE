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
		this.addError(1, `Erreur de syntaxe vCard : ${err.message}`);
		return {
			errors: this.errors,
			warnings: this.warnings,
			prospects: this.prospects
		};
	}

	const root = new ICAL.Component(jcalData);
	const vcards = root.name === 'vcard' ? [root] : root.getAllSubcomponents('vcard');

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
        const lineNumber = i+1; // Approximation du numéro de ligne pour les erreurs

		const n = card.getFirstPropertyValue('n');
		const nom = Array.isArray(n) ? (n[0] || '').trim() : '';
        if (!nom) {
	        this.addWarning(lineNumber, 'Nom absent ou vide sur la fiche vCard.');
        }

        const prenom = Array.isArray(n) ? (n[1] || '').trim() : '';
        if (!prenom) {
	        this.addWarning(lineNumber, 'Prénom absent ou vide sur la fiche vCard.');
        }
		
		const org = card.getFirstPropertyValue('org');
		const entreprise = Array.isArray(org) ? (org[0] || '').trim() : (org || '').trim();
        if (!entreprise) {
			this.addWarning(lineNumber, 'Propriété ORG absente ou vide : entreprise non renseignée.');
		}

		const fonction = (card.getFirstPropertyValue('title') || '').trim();
        if (!fonction) {
			this.addWarning(lineNumber, 'Propriété TITLE absente ou vide : fonction non renseignée.');
		}

		const email = (card.getFirstPropertyValue('email') || '').trim();
        if (!email) {
			this.addWarning(lineNumber, 'Propriété EMAIL absente ou vide.');
		}

		const remarque = (card.getFirstPropertyValue('note') || '').trim();
        if (!remarque) {
			this.addWarning(lineNumber, 'Propriété NOTE absente ou vide : remarque non renseignée.');
		}

		const cat = card.getFirstPropertyValue('categories');
		const domaine = Array.isArray(cat) ? (cat[0] || '').trim() : (cat || '').trim();
        if (!domaine) {
			this.addWarning(lineNumber, 'Propriété CATEGORIES absente : domaine non renseigné.');
		} else if (!VALID_DOMAINS.includes(domaine)) {
			this.addError(lineNumber, 'Domaine invalide dans CATEGORIES : "' + domaine + '".');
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
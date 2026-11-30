const ICAL = require('ical.js');

function VCardExporter() {
	this.errors = [];
}

VCardExporter.prototype.addError = function(message) {
	this.errors.push({
		file: 'export.vcf',
		line: 1,
		message: message
	});
};

function escapeVCardText(value) {
	if (typeof value !== 'string') return '';
	return value
		.replace(/\\/g, '\\\\')
		.replace(/\r\n|\r|\n/g, '\\n')
		.replace(/,/g, '\\,')
		.replace(/;/g, '\\;');
}

/**
 * Génère une chaîne vCard (.vcf) à partir d'un tableau de Prospect.
 * options : { domains?: string[] }
 */
VCardExporter.prototype.export = function(prospects, options = {}) {
	this.errors = [];

	if (!Array.isArray(prospects)) {
		this.addError('La liste des prospects doit être un tableau.');
		return { content: null, errors: this.errors };
	}

	const allowedDomains = Array.isArray(options.domains) && options.domains.length > 0 ? new Set(options.domains) : null;

	const filteredProspects = allowedDomains ? prospects.filter(p => p && allowedDomains.has(p.domaine)) : prospects;

	const vcardsText = [];

	for (let i = 0; i < filteredProspects.length; i++) {
		const p = filteredProspects[i];
		if (!p || typeof p !== 'object') {
			this.addError(`Prospect invalide à l'index ${i}.`);
			continue;
		}

		const card = new ICAL.Component('vcard');

		card.addPropertyWithValue('version', '3.0');

		const nom = (p.nom || '').trim();
		const prenom = (p.prenom || '').trim();
		const fullName = `${prenom} ${nom}`.trim() || (p.entreprise || '').trim() || 'Contact';

		card.addPropertyWithValue('fn', fullName);

		// N : Nom;Prénom;Autres prénoms;Préfixe;Suffixe
		const nProp = new ICAL.Property('n');
		nProp.setValue([nom, prenom, '', '', '']);
		card.addProperty(nProp);

		if (p.entreprise) {
			const orgProp = new ICAL.Property('org');
			orgProp.setValue([p.entreprise.trim()]);
			card.addProperty(orgProp);
		}

		if (p.fonction) {
			card.addPropertyWithValue('title', p.fonction.trim());
		}

		if (p.email) {
			const emailProp = card.addPropertyWithValue('email', p.email.trim());
			emailProp.setParameter('type', 'INTERNET');
		}

		if (p.telephone1) {
			const tel1Prop = card.addPropertyWithValue('tel', p.telephone1.trim());
			tel1Prop.setParameter('type', 'CELL');
		}

		if (p.telephone2) {
			const tel2Prop = card.addPropertyWithValue('tel', p.telephone2.trim());
			tel2Prop.setParameter('type', 'WORK');
		}

		if (p.domaine) {
			const catProp = new ICAL.Property('categories');
			catProp.setValue([p.domaine.trim()]);
			card.addProperty(catProp);
		}

		if (p.remarque) {
			card.addPropertyWithValue('note', escapeVCardText(p.remarque));
		}

		vcardsText.push(card.toString());
	}

	if (this.errors.length > 0) {
		return {
			content: null,
			errors: this.errors
		};
	}

	return {
		content: vcardsText.join('\r\n'),
		errors: []
	};
};

module.exports = VCardExporter;
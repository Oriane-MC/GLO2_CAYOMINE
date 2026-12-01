const ICAL = require('ical.js');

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

	// EF02 : un domaine inexistant interrompt le traitement avec un message explicite
	if (allowedDomains) {
		for (const d of allowedDomains) {
			if (!VALID_DOMAINS.includes(d)) {
				this.addError(`Domaine inexistant : "${d}".`);
			}
		}
		if (this.errors.length > 0) {
			return { content: null, errors: this.errors };
		}
	}

	const filteredProspects = allowedDomains ? prospects.filter(p => p && allowedDomains.has(p.domaine)) : prospects;

	if (filteredProspects.length === 0) {
		this.addError('Aucun prospect à exporter pour cette sélection.');
		return { content: null, errors: this.errors };
	}

	const vcardsText = [];

	for (let i = 0; i < filteredProspects.length; i++) {
		const p = filteredProspects[i];
		if (!p || typeof p !== 'object') {
			this.addError(`Prospect invalide à l'index ${i}.`);
			continue;
		}

		const card = new ICAL.Component('vcard');

		card.addPropertyWithValue('version', '4.0');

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
			card.addPropertyWithValue('email', p.email.trim());
		}

		if (p.tel1) {
			card.addPropertyWithValue('tel', p.tel1.trim());
		}

		if (p.tel2) {
			card.addPropertyWithValue('tel', p.tel2.trim());
		}

		if (p.domaine) {
			card.addPropertyWithValue('categories', p.domaine.trim());
		}

		if (p.remarque) {
			card.addPropertyWithValue('note', p.remarque);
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
		content: vcardsText.join('\r\n') + '\r\n',
		errors: []
	};
};

module.exports = VCardExporter;
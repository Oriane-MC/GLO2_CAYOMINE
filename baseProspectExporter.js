const Prospect = require('./prospect');
const BaseProspectParser = require('./baseProspectParser');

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

function BaseProspectExporter(options = {}) {
	this.fileName = options.fileName || 'BaseProspect';
	this.eol = options.eol || '\n';
	this.errors = [];
}

BaseProspectExporter.prototype.addError = function(lineNumber, message) {
	this.errors.push({
		file: this.fileName,
		line: lineNumber,
		message: message
	});
};

// Regroupe les prospects par domaine en conservant l'ordre d'apparition
BaseProspectExporter.prototype.groupByDomain = function(prospects) {
	const grouped = new Map();

	for (let i = 0; i < prospects.length; i++) {
		const p = prospects[i];
		const domaine = (p.domaine || '').trim();
        const indexRef = i + 1;

		if (!VALID_DOMAINS.includes(domaine)) {
			this.addError(indexRef, `Domaine invalide ou manquant pour l'export BaseProspect : "${domaine}".`);
			continue;
		}

		if (!grouped.has(domaine)) {
			grouped.set(domaine, []);
		}
		grouped.get(domaine).push({ prospect: p, indexRef });
	}

	return grouped;
};

// Vérifie que les champs obligatoires de la grammaire ABNF sont renseignés
BaseProspectExporter.prototype.validateRequiredFields = function(prospect, indexRef) {
	const requiredFields = [
		['Nom', prospect.nom],
		['Prénom', prospect.prenom],
		['Entreprise', prospect.entreprise],
		['Fonction', prospect.fonction],
		['Email', prospect.email],
		['Téléphone1', prospect.tel1]
	];

	let ok = true;
	for (const [label, val] of requiredFields) {
		if (!val || String(val).trim() === '') {
			this.addError(indexRef, `Champ obligatoire manquant pour l'export BaseProspect : ${label}.`);
			ok = false;
		}
	}
	return ok;
};

// Formate une fiche prospect selon l'ordre strict de l'ABNF
BaseProspectExporter.prototype.formatProspect = function(prospect, indexRef) {
	if (!this.validateRequiredFields(prospect, indexRef)) {
		return null;
	}

	const lines = [
		`Nom : ${String(prospect.nom).trim()}`,
		`Prénom : ${String(prospect.prenom).trim()}`,
		`Entreprise : ${String(prospect.entreprise).trim()}`,
		`Fonction : ${String(prospect.fonction).trim()}`,
		`Email : ${String(prospect.email).trim()}`,
		`Téléphone1 : ${String(prospect.tel1).trim()}`
	];

	// champ-tel2 est optionnel dans l'ABNF : on ne l'ajoute que s'il est renseigné
	if (prospect.tel2 && String(prospect.tel2).trim() !== '') {
		lines.push(`Téléphone2 : ${String(prospect.tel2).trim()}`);
	}

	// champ-remarque est obligatoire dans l'ABNF, sa valeur peut être vide
	const remarque = prospect.remarque ? String(prospect.remarque).trim() : '';
	lines.push(`Remarque : ${remarque}`);

	return lines.join(this.eol);
};

// Génère le texte complet au format BaseProspect
BaseProspectExporter.prototype.generate = function(prospects, domains = []) {
    this.errors = [];

	if (!Array.isArray(domains)) {
		domains = [];
	}

	if (!Array.isArray(prospects) || (prospects.length === 0 && domains.length === 0)) {
		this.addError(1, 'Aucun prospect à exporter vers BaseProspect.');
        return {
			content: null,
			errors: this.errors
		};
	}

	const grouped = this.groupByDomain(prospects);

	// Ordre : d'abord les domaines de la liste "domains" (même sans prospect), puis ceux qui n'apparaissent que dans les prospects
	const ordered = new Map();
	for (const d of domains) {
		if (VALID_DOMAINS.includes(d)) {
			ordered.set(d, grouped.get(d) || []);
		}
	}
	for (const [d, items] of grouped.entries()) {
		if (!ordered.has(d)) {
			ordered.set(d, items);
		}
	}

	const outputLines = [];

	for (const [domaine, items] of ordered.entries()) {
		const domainLines = [];
		for (let i = 0; i < items.length; i++) {
			const formatted = this.formatProspect(items[i].prospect, items[i].indexRef);
			if (formatted !== null) {
				domainLines.push(formatted);
			}
		}

		
		outputLines.push(`### Domaine : ${domaine}`);
		outputLines.push(...domainLines);

	}

	if (this.errors.length > 0 || outputLines.length === 0) {
		if (outputLines.length === 0 && this.errors.length === 0) {
			this.addError(1, 'Aucun prospect exportable trouvé.');
		}
		return {
			content: null,
			errors: this.errors
		};
	}

	outputLines.push('END');

	const content = outputLines.join(this.eol) + this.eol;

	// Vérification finale : le fichier produit doit être accepté par notre propre parseur (ENF05)
	const check = new BaseProspectParser(this.fileName).parse(content);
	if (check.errors.length > 0) {
		check.errors.forEach(e => this.addError(e.line, 'Fichier généré non conforme : ' + e.message));
		return {
			content: null,
			errors: this.errors
		};
	}

	return {
		content: content,
		errors: this.errors
	};
};

module.exports = BaseProspectExporter;
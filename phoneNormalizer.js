/**
 * Normalise un numéro de téléphone français vers le format national "0XXXXXXXXX"
 * (0 suivi de 9 chiffres). Retourne null si la valeur est invalide ou non française.
 */
function normalizePhone(rawValue) {
	if (typeof rawValue !== 'string') {
		return null;
	}

	let value = rawValue.trim();
	if (value.length === 0) {
		return null;
	}

	// Supprime un éventuel préfixe "tel:" et les paramètres vCard après ";"
	value = value.replace(/^tel:/i, '').split(';')[0];

	// Supprime espaces (y compris insécables), points, tirets, parenthèses et slashs
	let cleaned = value.replace(/[\s\u00A0\u202F.\-\(\)\/]/g, '');

	if (cleaned.length === 0) {
		return null;
	}

	// Convertit l'indicatif international français (+33 ou 0033) vers "0"
	if (cleaned.startsWith('+33')) {
		cleaned = '0' + cleaned.slice(3);
	} else if (cleaned.startsWith('0033')) {
		cleaned = '0' + cleaned.slice(4);
	}

	// Corrige le cas "+33 (0)6..." -> "006..." en "06..."
	if ((/^00[1-9][0-9]{8}$/).test(cleaned)) {
		cleaned = cleaned.slice(1);
	}

	// Format strict requis : "0" suivi de 9 chiffres
	if (!(/^0[0-9]{9}$/).test(cleaned)) {
		return null;
	}

	return cleaned;
}

module.exports = normalizePhone;
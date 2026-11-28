//objet prospect issu d'un fichier et utilisable maintenant
const Prospect = function(domaine, nom, prenom, entreprise, fonction, email, tel1, tel2, remarque) {
	this.domaine = domaine;
	this.nom = nom;
	this.prenom = prenom;
	this.entreprise = entreprise;
	this.fonction = fonction;
	this.email = email;
	this.tel1 = tel1;
	this.tel2 = tel2 || "";
	this.remarque = remarque || "";
};

module.exports = Prospect;

//Prospect.prototype.nomFonction = function(param) { return  ; }
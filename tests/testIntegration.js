import assert from 'node:assert/strict';
import fs from 'node:fs';

// Modules CommonJS de ton camarade
import BaseProspectParser from '../baseProspectParser.js';
import BaseProspectExporter from '../baseProspectExporter.js';
import VCardParser from '../vCardParser.js';
import VCardExporter from '../vCardExporter.js';

// Tes fonctions métier dans prospectManager.js
import {
  analyserDoublons,
  detecterConflits,
  fusionnerDoublons,
  trierParDateRemarque
} from '../prospectManager.js';

console.log("=== DÉMARRAGE DU TEST D'ASSEMBLAGE COMPLET ===");

// 1. Lecture des fichiers bruts depuis le disque
const texteBase = fs.readFileSync('./tests/test_base.vcf', 'utf-8');
const texteImport = fs.readFileSync('./tests/test_integration.vcf', 'utf-8');

// 2. Parsing via les classes de ton camarade
const parserBase = new BaseProspectParser('test_base.vcf');
const resBase = parserBase.parse(texteBase);
assert.equal(resBase.errors.length, 0, `Erreurs BaseProspectParser : ${JSON.stringify(resBase.errors)}`);

const parserVCard = new VCardParser('test_integration.vcf');
const resImport = parserVCard.parse(texteImport);
assert.equal(resImport.errors.length, 0, `Erreurs VCardParser : ${JSON.stringify(resImport.errors)}`);

const prospectsEnBase = resBase.prospects;
const nouveauxProspects = resImport.prospects;
console.log(`1. Lecture OK : ${prospectsEnBase.length} en base, ${nouveauxProspects.length} importés.`);

// 3. Détection des doublons avec ton prospectManager.js
const tousLesProspects = [...prospectsEnBase, ...nouveauxProspects];
const { uniques, doublons } = analyserDoublons(tousLesProspects);

assert.equal(uniques.length, 1, "Marie Curie doit être l'unique prospect sans doublon.");
assert.equal(doublons.length, 2, "Dupont et Martin doivent être détectés comme doublons.");
console.log("2. Détection des doublons OK.");

// 4. Simulation de l'arbitrage CLI (sur les conflits détectés)
const arbitrages = doublons.map((groupe) => {
  const conflits = detecterConflits(groupe);
  // Dupont a un conflit sur 'fonction' (Responsable vs Directeur)
  // Martin a un conflit sur 'entreprise' (Acme vs BetaCorp)
  const choix = {};
  if (conflits.fonction) choix.fonction = 'Directeur';
  if (conflits.entreprise) choix.entreprise = 'BetaCorp';
  return choix;
});

// 5. Fusion et tri chronologique
const prospectsFusionnes = fusionnerDoublons(uniques, doublons, arbitrages);
const listeFinale = trierParDateRemarque(prospectsFusionnes, 'desc');

assert.equal(listeFinale.length, 3, "Il doit rester exactement 3 fiches après fusion.");
console.log("Détail listeFinale :", listeFinale.map(p => ({
  nom: p.nom,
  remarque: p.remarque
})));
assert.equal(listeFinale[0].nom.toUpperCase(), 'DUPONT', "Dupont (25/11/26) doit être en premier.");
console.log("3. Fusion et tri chronologique OK.");

// 6. Exportation vCard (.vcf)
const vcardExp = new VCardExporter();
const exportVcf = vcardExp.export(listeFinale);
assert.equal(exportVcf.errors.length, 0, `Erreurs VCardExporter : ${JSON.stringify(exportVcf.errors)}`);
fs.writeFileSync('./test_export_resultat.vcf', exportVcf.content, 'utf-8');

// 7. Exportation BaseProspect (sauvegarde interne)
// Note : si prospectManager sépare les remarques avec ' | ', on les reconvertit en '; ' pour l'ABNF de BaseProspect
const listePourBase = listeFinale.map((p) => ({
  ...p,
  remarque: p.remarque ? p.remarque.replace(/\s*\|\s*/g, '; ') : ''
}));

const baseExp = new BaseProspectExporter({ fileName: 'test_base_sauvegardee.txt' });
const exportBase = baseExp.generate(listePourBase, resBase.domains);
assert.equal(exportBase.errors.length, 0, `Erreurs BaseProspectExporter : ${JSON.stringify(exportBase.errors)}`);
fs.writeFileSync('./test_base_sauvegardee.txt', exportBase.content, 'utf-8');

console.log("4. Exportations OK -> 'test_export_resultat.vcf' et 'test_base_sauvegardee.txt' générés !");
console.log("=== SUCCÈS TOTAL : TOUTES LES BRIQUES FONCTIONNENT ENSEMBLE ===");
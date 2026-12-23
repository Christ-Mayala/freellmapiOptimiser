// Sanitization côté client — aligné sur le backend
// Nettoie les placeholders PII qui pourraient être échoés par le modèle
export function sanitizeResponseContent(content: string): string {
  // Retire un éventuel bloc de raisonnement interne ([think]...[/think])
  // que certains modèles ajoutent au début de la réponse.
  let cleaned = content
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim();
  if (cleaned.length === 0) cleaned = '';
  return cleaned
    .replace(/\[CONTACT\]/gi, '[UTILISATEUR]')
    .replace(/\[NUMÉRO\]/gi, '[NUMÉRO]')
    .replace(/\[EMAIL\]/gi, '[EMAIL]')
    .replace(/\[COMPTE\]/gi, '[COMPTE]');
}

// CORRECTION MARKDOWN ULTRA-RENFORCÉE : gère TOUS les cas, y compris tout en une ligne !
export function preprocessMarkdown(content: string): string {
  let result = content;
  
  // 0. D'abord, normaliser TOUS les retours à la ligne et les caractères de contrôle
  result = result.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  // 1. CORRECTION DES TITRES (le plus important)
  // a) Ajouter un espace après les dièses si manquant (##Titre → ## Titre)
  result = result.replace(/(#{1,6})([^\s#])/g, '$1 $2');
  // b) Ajouter DEUX retours à la ligne AVANT chaque titre (sauf si début de chaîne)
  result = result.replace(/(^|\n)(#{1,6} [^\n]+)/g, '$1\n$2');
  // c) Ajouter DEUX retours à la ligne APRÈS chaque titre
  result = result.replace(/(#{1,6} [^\n]+)($|\n)/g, '$1\n\n');

  // 2. CORRECTION DES LISTES (à puces et numérotées)
  // a) Ajouter un retour à la ligne avant chaque item de liste (s'il suit du texte)
  result = result.replace(/([^\n])([*+-] [^\n]+)/g, '$1\n$2');
  result = result.replace(/([^\n])(\d+\. [^\n]+)/g, '$1\n$2');
  // b) Ajouter un retour à la ligne après chaque item de liste
  result = result.replace(/([*+-] [^\n]+)($|\n)/g, '$1\n');
  result = result.replace(/(\d+\. [^\n]+)($|\n)/g, '$1\n');

  // 3. CORRECTION DES PARAGRAPHES (si tout en une ligne)
  // Insérer un retour à la ligne entre : point/interrogation/exclamation + espace + majuscule
  result = result.replace(/([.!?])\s+([A-ZÀ-ÖØ-Þ])/g, '$1\n\n$2');

  // 4. CORRECTION DES BLOCS DE CODE
  result = result.replace(/([^\n])(```)/g, '$1\n\n$2');
  result = result.replace(/(```)([^\n])/g, '$1\n$2');

  // 5. CORRECTION DU GRAS/ITALIQUE
  result = result.replace(/\*\*\s*([^*]+?)\s*\*\*/g, '**$1**');
  result = result.replace(/\*\s*([^*]+?)\s*\*/g, '*$1*');

  // 6. NETTOYAGE FINAL
  // a) Retirer les retours à la ligne multiples consécutifs (max 2)
  result = result.replace(/\n{3,}/g, '\n\n');
  // b) Retirer les espaces en fin de ligne
  result = result.replace(/[ \t]+$/gm, '');
  // c) Trim final
  result = result.trim();

  // 7. DÉTECTION D'URGENCE : si AUCUN retour à la ligne, on force des ruptures
  if (!result.includes('\n') && result.length > 200) {
    // Essayer de couper aux titres
    let tempResult = result.replace(/(#{1,6} [^\s]+)/g, '\n\n$1\n\n');
    // Puis couper aux listes
    tempResult = tempResult.replace(/([*+-] [^\s]+)/g, '\n$1');
    // Puis couper aux points
    tempResult = tempResult.replace(/([.!?])\s+/g, '$1\n\n');
    // Si ça marche, utiliser ça
    if (tempResult.includes('\n')) {
      result = tempResult;
    }
  }

  return result;
}

// Fonction pour corriger les paths SVG générés par Mermaid (erreur arc flag)
export function fixSvgPaths(svg: string): string {
  return svg
    // Corriger les flags d'arc collés (ex: a2 0 01-2 2 → a 2 0 0 1 -2 2)
    .replace(/([aAcChHvV])(\d)/g, '$1 $2')
    .replace(/(\d)([aAcChHvV])/g, '$1 $2')
    // Corriger les flags d'arc (0 ou 1) collés aux coordonnées
    .replace(/([0-9])([01])(-?[0-9])/g, '$1 $2 $3')
    .replace(/([0-9])([01])([aAcChHvV])/g, '$1 $2 $3');
}


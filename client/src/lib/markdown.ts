export function sanitizeResponseContent(content: string): string {
  return content
    .replace(/\[CONTACT\]/gi, '[UTILISATEUR]')
    .replace(/\[NUMÉRO\]/gi, '[NUMÉRO]')
    .replace(/\[EMAIL\]/gi, '[EMAIL]')
    .replace(/\[COMPTE\]/gi, '[COMPTE]');
}

export function preprocessMarkdown(content: string): string {
  let result = content;

  // 0. Normaliser les retours à la ligne
  result = result.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 1. CORRECTION DES TITRES
  result = result.replace(/(#{1,6})([^\s#])/g, '$1 $2');
  result = result.replace(/(^|\n)(#{1,6} [^\n]+)/g, '$1\n$2');
  result = result.replace(/(#{1,6} [^\n]+)($|\n)/g, '$1\n\n');

  // 2. CORRECTION DES LISTES
  result = result.replace(/([^\n])([*+-] [^\n]+)/g, '$1\n$2');
  result = result.replace(/([^\n])(\d+\. [^\n]+)/g, '$1\n$2');
  result = result.replace(/([*+-] [^\n]+)($|\n)/g, '$1\n');
  result = result.replace(/(\d+\. [^\n]+)($|\n)/g, '$1\n');

  // 3. CORRECTION DES PARAGRAPHES
  result = result.replace(/([.!?])\s+([A-ZÀ-ÖØ-Þ])/g, '$1\n\n$2');

  // 4. CORRECTION DES BLOCS DE CODE
  result = result.replace(/([^\n])(```)/g, '$1\n\n$2');
  result = result.replace(/(```)([^\n])/g, '$1\n$2');

  // 5. CORRECTION DU GRAS/ITALIQUE
  result = result.replace(/\*\*\s*([^*]+?)\s*\*\*/g, '**$1**');
  result = result.replace(/\*\s*([^*]+?)\s*\*/g, '*$1*');

  return result;
}

export function fixSvgPaths(svg: string): string {
  return svg;
}

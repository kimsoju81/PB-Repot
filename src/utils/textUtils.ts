/**
 * Utility to calculate line breaks for text based on Canvas measureText width.
 */
export const getLinesFromText = (
  text: string,
  font: string,
  maxWidth: number
): string[] => {
  // Use a singleton canvas to measure text
  const canvas = (getLinesFromText as any).canvas || ((getLinesFromText as any).canvas = document.createElement('canvas'));
  const context = canvas.getContext('2d');
  if (!context) return [text];
  
  context.font = font;

  const words = text.split(' ');
  const lines: string[] = [];
  if (words.length === 0) return [''];
  
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = context.measureText(currentLine + ' ' + word).width;
    if (width <= maxWidth) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
};

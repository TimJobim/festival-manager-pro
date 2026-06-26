const fs = require('fs');

const path = './src/lib/quadrilhas-cadastradas.ts';
const content = fs.readFileSync(path, 'utf8');

function sortArrayString(content, arrayName) {
  const regex = new RegExp(`export const \${arrayName}: QuadrilhaCadastrada\\[\\] = \\[\n([\\s\\S]*?)\n\\];`);
  const match = content.match(regex);
  if (!match) return content;
  
  const innerContent = match[1];
  const items = innerContent.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  // Sort items
  items.sort((a, b) => {
    // Extract name
    const matchA = a.match(/nome: "(.*?)"/);
    const matchB = b.match(/nome: "(.*?)"/);
    if (!matchA || !matchB) return 0;
    
    const nameA = matchA[1].normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
    const nameB = matchB[1].normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
    
    if (nameA < nameB) return -1;
    if (nameA > nameB) return 1;
    
    // Fallback to city
    const cityA = a.match(/cidade: "(.*?)"/)?.[1] || "";
    const cityB = b.match(/cidade: "(.*?)"/)?.[1] || "";
    if (cityA < cityB) return -1;
    if (cityA > cityB) return 1;
    
    return 0;
  });
  
  const newInner = items.map(l => '  ' + l).join('\n');
  return content.replace(regex, `export const \${arrayName}: QuadrilhaCadastrada[] = [\n\${newInner}\n];`);
}

let newContent = sortArrayString(content, 'QUADRILHAS_ADULTA');
newContent = sortArrayString(newContent, 'QUADRILHAS_INFANTIL');

fs.writeFileSync(path, newContent, 'utf8');
console.log('Sorted successfully');

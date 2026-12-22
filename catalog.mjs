// يحوّل قائمة IASJ المطابَقة مع Crossref إلى catalog.json:  node catalog.mjs <merged.json> <list_ar.json>
import fs from 'node:fs'; import path from 'node:path'; import { journals } from './journals.mjs';
const [m, a] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f))), seen = new Set(), out = [];
const own = new Set(['24117986', '23121637', '2710124X', '2664469X', '19948999', '23130059', '23128135', '2790346X', '30065828', '29580722', '22244719', '29586941', '27102165']);
for (const j of m.filter(j => j.cr >= 20).sort((x, y) => y.cr - x.cr)) {
  if (j.issn.some(x => own.has(x))) continue;
  if (j.issn.some(x => seen.has(x))) { console.log('shared ISSN, skipped:', j.name, j.issn.join()); continue; }
  j.issn.forEach(x => seen.add(x));
  out.push({ id: 'j' + j.id, ar: a.items[j.id].name, en: j.name, uni: a.items[j.id].uni, site: 'https://iasj.mohesr.gov.iq/journals/journal/view/' + j.id, issn: j.issn.map(x => x.slice(0, 4) + '-' + x.slice(4)), dois: j.cr });
}
fs.writeFileSync(path.join(import.meta.dirname, 'catalog.json'), '[\n' + out.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
console.log('journals', out.length, 'dois', out.reduce((s, j) => s + j.dois, 0), '| unis', new Set(out.map(j => j.uni)).size, '| existing uni names unknown to IASJ:', [...new Set(journals.map(j => j.uni))].filter(u => !Object.values(a.items).some(x => x.uni === u)).join('، ') || 'none');

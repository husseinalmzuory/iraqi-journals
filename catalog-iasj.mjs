// يكتب catalog-iasj.json: المجلات التي لا تغطيها المصادر الأخرى وتُسحب من صفحات IASJ
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, rd = f => JSON.parse(fs.readFileSync(path.join(here, f))), S = '../survey/iasj/';
const ar = new Map(Object.entries(rd(S + 'list_ar.json').items)), own = new Set(fs.readFileSync(path.join(here, 'catalog.mjs'), 'utf8').match(/const own = new Set\(\[([^\]]*)/)[1].match(/\w{8}/g)), have = new Set(rd('catalog.json').map(j => j.id));
const l = rd(S + 'merged.json').filter(j => !have.has('j' + j.id) && !j.issn.some(i => own.has(i)) && +j.issues && String(j.id) !== '428' /* آداب الكوفة، مسحوبة من موقعها */).map(j => { const a = ar.get(String(j.id)); return { id: 'j' + j.id, ar: a?.name || j.name, en: j.name, uni: a?.uni || j.uni, site: 'https://iasj.mohesr.gov.iq/journals/journal/view/' + j.id }; });
fs.writeFileSync(path.join(here, 'catalog-iasj.json'), '[\n' + l.map(j => JSON.stringify(j)).join(',\n') + '\n]\n'); console.log(l.length);

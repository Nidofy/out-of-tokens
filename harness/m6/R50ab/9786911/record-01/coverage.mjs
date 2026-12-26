import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {coverageWarning} from '../../../qualification/summary-table.mjs';
const doc=f=>JSON.parse(readFileSync(join(process.argv[2],f+'.json')));
console.log(coverageWarning(doc('audit'),doc('summary'),doc('completion'))[0]);

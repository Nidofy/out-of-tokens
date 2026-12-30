// Source and tools are frozen together. The subsequent evidence commit records
// their SHA and browser measurements without changing the packager identity.
export const tools=[
    'scripts/m7/package-inputs.mjs',
    'scripts/m7/release-examples.mjs',
    'scripts/m7/package.mjs',
    'scripts/m7/package-scenarios.mjs',
    'scripts/m7/README.txt',
    'scripts/m7/start.mjs',
    'scripts/m7/verify-package.mjs',
    'scripts/m7/compare-packages.mjs',
    'scripts/m7/verify-release-examples.mjs',
    'scripts/m7/reference-engine.mjs',
    'scripts/m7/package-jobs.mjs',
    'scripts/m7/panel-bounds.mjs',
    'scripts/m7/package-smoke.mjs',
    'scripts/m7/lab.mjs',
    'scripts/ui4/verify-ui402-browser.mjs',
    'scripts/ui4/ui402-layout.mjs',
    'scripts/ui5/verify-ui5-browser.mjs',
    'scripts/ui5/closure-cases.mjs',
    'scripts/ui5/art-verify.mjs',
    'scripts/ui5/art-audit.py',
    'scripts/m7/verify-inheritance.mjs',
    'scripts/m7/inheritance-cases.mjs',
    'scripts/m7/import-ui.mjs',
    'scripts/m7/inheritance-probe.mjs',
    'scripts/m7/verify-traces.mjs',
    'scripts/m7/trace-corpus.mjs',
    'scripts/m7/trace-probe.mjs',
    'scripts/m7/verify-closure.mjs',
    'scripts/m7/throughput.mjs',
    'scripts/m7/verify-economy.mjs',
    'scripts/m7/balance-city.mjs',
    'scripts/m7/balance-rotation.mjs',
    'scripts/m7/historical-city.mjs',
    'scripts/m7/protect-release.mjs',
    'scripts/m7/preview-check.mjs',
    'scripts/m7/art-source.mjs',
    'scripts/city/notices.mjs',
    'scripts/city/zip.mjs'
];

export const evidence='harness/m7/0201/';
export const targetFile=evidence+'release-target.json';
export const channels=['chrome','msedge'];
export const browserFiles=['x04',...channels.flatMap(id=>['ui402-'+id,'ui5-'+id,'ui5-'+id+'-matrix'])]
    .map(key=>evidence+key+'.json');
export const product=['apps','packages','tools/m6-legacy-export','content','art','pnpm-lock.yaml','package.json',
    'pnpm-workspace.yaml','tsconfig.base.json','tsconfig.json','harness/m7/vectors-0.20.1.json',
    'harness/m7/scenarios','harness/m7/0190','harness/m7/0191',evidence+'trajectories-tuned.json.gz',
    evidence+'trace-tuned-candidate.json',evidence+'balance/wardrobe.json',evidence+'balance/wardrobe.json.gz',
    evidence+'native-sources.json.gz',...tools];

// npm test: 엔진 회귀 테스트(15개)와 좌석별 정보 숨김 테스트를 돌린다.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
writeFileSync('test/engine-cjs.cjs', readFileSync('src/engine.js', 'utf8').replace(/\nexport default Citadels;\s*$/, '\nmodule.exports = Citadels;\n'));
execFileSync('node', ['test/engine.test.cjs'], { stdio: 'inherit' });
execFileSync('node', ['test/view.test.mjs'], { stdio: 'inherit' });

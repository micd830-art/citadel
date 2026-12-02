// public/index.html 을 client/ 소스와 src/engine.js 로 다시 만든다. (npm run build)
// 결과물 public/ 은 저장소에 함께 올려 두므로, Cloudflare는 빌드 없이 바로 배포한다.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const engine = readFileSync('src/engine.js', 'utf8').replace(/\nexport default Citadels;\s*$/, '\n');
const css = readFileSync('client/style.css', 'utf8');
const ui = readFileSync('client/ui.js', 'utf8');
const page = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Citadel</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=IBM+Plex+Sans+KR:wght@400;500;600&family=Nanum+Pen+Script&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body>
<div id="app"><p style="color:#F1E4C5;padding:40px;font-family:serif">테이블을 차리는 중…</p></div>
<script>window.CITADEL_ONLINE = true;</script>
<script>
${engine}
${ui}
</script>
</body>
</html>
`;
mkdirSync('public', { recursive: true });
writeFileSync('public/index.html', page);
console.log('public/index.html', page.length, 'bytes');

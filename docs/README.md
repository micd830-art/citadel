# CITADELS · 시타델 — 개발 문서 패키지

기준일 2026-12-02 | v0.2 (구현 v0.6.2 반영) | 언어 한국어

## 읽는 순서
1. MASTER_PLAN.md — 합의된 전체 기획과 미확정 사항
2. PRD.md / GDD.md / DESIGN.md — 제품, 규칙, 디자인
3. ARCHITECTURE.md / DATABASE.md / API.md — 기술 계약
4. GAME_ENGINE.md / AI_ENGINE.md / ASSETS.md — 구현 세부 설계
5. TEST_PLAN.md / ROADMAP.md / AGENTS.md — 검증과 작업 규약
6. DEVELOPMENT_PROMPTS.md — 단계별 코딩 에이전트용 프롬프트

저장소에 복사할 때 AGENTS.md는 루트에, 나머지는 docs/에 둔다. README는 패키지 안내이며 세부 문서 12종에 포함하지 않는다.

표기: **확정** = 인터뷰 합의, **제안** = 구현을 위한 임시 기본값, **검증 필요** = 카드 원문·권리·실제 환경 확인 후 확정. 문서는 구현 완료 또는 테스트 통과를 의미하지 않는다.

## 참고 자료
- [2016 공식 규칙서](https://images-cdn.zmangames.com/us-east-1/filer_public/57/62/576229ab-7747-4cda-9946-cc4b6514dc32/wr02_citadels_rules.pdf) — 판본과 인원별 규칙. PDF 화면 조회는 502 오류로 실패하여 텍스트 추출 및 HTML 대조를 사용했다.
- [2016 규칙 HTML 대조본](https://www.rulespal.com/citadels/rulebook)
- [초기판 8건물 규칙 대조](https://ezmail.ultraboardgames.com/citadels/game-rules.php)
- [Cloudflare DO 요금](https://developers.cloudflare.com/durable-objects/platform/pricing/), [DO 한도](https://developers.cloudflare.com/durable-objects/platform/limits/), [D1 요금](https://developers.cloudflare.com/d1/platform/pricing/), [D1 한도](https://developers.cloudflare.com/d1/platform/limits/), [Workers 요금](https://developers.cloudflare.com/workers/platform/pricing/)

공식 카드 문구·이미지의 복제본은 포함하지 않는다. 정식 한글 명칭, 카드별 비용·수량·효과 및 권리 확인은 콘텐츠 검증 단계에서 수행한다. 실제 소스 코드, 에셋, 배포된 서비스는 포함하지 않는다.

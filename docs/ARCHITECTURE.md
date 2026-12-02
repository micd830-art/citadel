# ARCHITECTURE — 시스템 구조

## 구성
```
Browser (React/Vite/Zustand) ── HTTPS/WSS ── Worker (auth/lobby/router)
                 │                               │
                 └─ Pages assets                 ├─ D1 (guests/sessions/room index)
                                                 └─ Room Durable Object (SQLite)
                                                    ├─ game-engine
                                                    ├─ ai-engine
                                                    └─ hibernatable sockets + alarms
```
서버가 유일한 권위. 클라이언트는 의도를 보내며 승인된 뷰만 렌더링. 전체 GameState를 브라우저 번들·응답에 포함하지 않는다. 공개 카드 정의와 효과 설명은 공유 가능하나 덱 순서/개인 정보/시드 금지.

## 모노레포
```
apps/web/                 # React, Vite, CSS Modules, Zustand
apps/server/              # Wrangler, Workers, RoomDO, D1 migrations
packages/shared/          # Zod protocol, public/private view types
packages/game-data/       # immutable versioned catalog
packages/game-engine/     # pure domain transition + projection
packages/ai-engine/       # view-based policy
packages/ui/              # reusable components
assets/                   # original or licensed assets
 tests/                   # integration/e2e/simulation
 docs/                    # plans and decisions
```
의존 방향: shared ← game-data ← game-engine ← ai-engine/server; web은 shared, 공개 game-data, ui만 사용. 서버 엔진 테스트를 UI 없이 실행. pnpm workspace, 잠금 파일, TypeScript strict, Zod runtime validation, Vitest. 버전은 실제 설치 시 검증 및 고정.

## 행동 처리와 동시성
1. Worker에서 쿠키 인증과 Origin 검증, 방 라우팅.
2. DO에서 회원 및 seat/role 검증, requestId 중복 체크, gameId/stateVersion/controllerEpoch 확인.
3. 동기 순수 엔진으로 합법 행동과 새 상태 계산; 직렬화된 DO 내부 처리에서 외부 await로 경합 유발 금지.
4. SQLite transaction으로 snapshot, idempotency receipt, deadline을 함께 저장. DB 저장 성공 전 브로드캐스트 금지.
5. 플레이어별 projection 전송. 일시 장애 후 최신 스냅샷으로 복구. D1 방 목록은 색인에 불과하며 DO가 원본. 색인 갱신 실패는 재시도/정리, 게임 행동은 재실행하지 않음.

## 타이머/연결/AI
서버 절대 만료 시각, 브라우저 로컬 표시. DO alarm은 가장 가까운 유예·턴·정리 작업을 예약. 알람은 재실행 가능하고 조건/epoch 검증으로 무해해야 한다. 스냅샷에 원하는 deadline 저장, 알람 예약 실패 시 다음 이벤트/재연결에서 reconcile(알람 복구 테스트 필수). hibernation 후 생성자에서 상태·소켓 attachment 복원. 일반 accept 대신 Hibernation API. 폴링/초당 방송 금지. AI 행동은 제한된 CPU에서 작은 단위로 실행. 전원 실제 유저 이탈 시 일시정지, 타이머 잔여 저장. 재접속 후 재개 정책: 방장 승인 제안.

## 보안과 운영
HttpOnly/Secure/SameSite 세션 쿠키, 토큰 해시 저장, 요청 검증, rate limit, 코드 추측 방지, 채팅 HTML 이스케이프, CSP, 로그 비밀 마스킹. Pages와 Worker는 동일 사이트 라우팅을 권장(정확한 무료 도메인/쿠키 환경은 배포 검증); 별도 오리진이면 명시적인 허용 Origin 및 credential CORS, CSRF 검사, 쿠키 정책 실증이 필수. URL에 세션 토큰 넣지 않는다. 방장도 서버 권한 우회 불가.

## 비용 제약 (2026-12-01 확인, 변동 가능)
Workers Free/SQLite DO 사용. DO 무료 문서: 요청 100,000/일, duration 13,000 GB-s/일; SQLite와 D1 각각 문서상 읽기 500만/일, 쓰기 10만/일, 저장 5GB 총량. D1 무료 DB당 500MB/10개 제한. 알람과 인덱스 쓰기도 사용량에 포함. 실제 계정 대시보드에서 집계 범위와 한도를 검증. 일 한도는 UTC 기준, 초과 시 오류 가능. 유료 플랜 자동 전환 금지, 제한 감지 시 신규 방 억제/안내, 가능한 정상 저장 상태 유지. 무료 CPU 제한 실측 후 AI 계산량 축소. 테스트 1만판은 로컬 실행.

출처: https://developers.cloudflare.com/durable-objects/platform/pricing/ 및 https://developers.cloudflare.com/d1/platform/limits/ , README의 추가 링크.

## 배포/버전
로컬, staging, production 리소스 분리. GitHub Actions CI, 테스트 통과 후 운영 승인. DO schema migration은 이전 버전과 호환, 진행 중 경기는 rulesetVersion/engineVersion에 고정; 유지 불가능하면 새 방 생성 중단 후 기존 경기 종료 대기. 롤백은 데이터 마이그레이션 호환성 검증 필요. 인프라 생성 및 실제 배포는 아직 하지 않음.

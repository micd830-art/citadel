# GAME_ENGINE — 게임 규칙 엔진 설계

## 인터페이스 (제안)
```ts
interface TransitionResult { state: GameState; events: DomainEvent[] }
function getLegalActions(state: GameState, actor: ActorId): LegalAction[];
function transition(state: GameState, cmd: ValidatedCommand, now: number): TransitionResult;
function project(state: GameState, viewer: SeatId): PlayerView;
function score(state: GameState): ScoreBreakdown[];
```
UI/DB/WebSocket 의존성 없는 순수 엔진. now, RNG 상태를 입력으로 받아 재현 가능해야 한다. 명령 처리 실패 시 기존 상태 변경 금지. 서버만 전체 상태에 접근. 역할/건물 데이터 immutable, 버전 고정.

## 상태 구조
`RoomState { status, settings, seats, host, game, connections }`;
`GameState { gameId, version, rulesetVersion, round, phase, seats, crownSeat, deck, rolePool, selection, turn, pendingPrompts, effects, taxPool, rng, firstCompletedSeat, finalResult }`.
`Seat { seatId, guestId?, controller, controllerEpoch, gold, hand, city, roleIds, ready, aiLevel }`.
`DistrictInstance { instanceId, definitionId, beautified, attachedCards }`. 모든 실물 카드 인스턴스 ID는 고유; 공개 도시에 없는 비공개 인스턴스 ID 전송 금지.

## 상태 머신
```
LOBBY → SETUP → DRAFT → CALL_ROLE → TURN_RESOURCE
                 ↑          ↑          ↓
              ROUND_END ← TURN_END ← ACTION ↔ WAIT_PROMPT
                 ↓
               SCORE → FINISHED → LOBBY/SETUP
```
PAUSED는 현재 상태 위에 별도 관리, ABORTED는 종단. 프롬프트마다 owner, kind, legal options, context, continuation, deadline. 호출할 직업이 없거나 제거된 경우 엔진이 규칙에 맞춰 진행; 비공개 정보 공개 금지. 왕관 소유자 변경은 다음 라운드 순서에 반영.

## 드래프트
- 2인: 8장 중 한 장 비공개 제외. 왕관 좌석이 1장을 선택. 이후 상대→왕관→상대가 번갈아 남은 카드에서 한 장 보유, 한 장 비공개 버림. 각자 2장.
- 3인: 9장 중 한 장 비공개 제외. 왕관부터 좌석 순으로 첫 카드 1장씩 선택. 세 번째 선택 후 남은 5장 중 1장 무작위 비공개 제외. 두 번째 순회에서 1장씩 선택 후 마지막 미선택 카드 비공개 제외.
- 4~8인: GDD의 인원표에 따라 공개 제외(4번 금지)와 초기 비공개 제외. 순차적으로 한 장씩 선택. 직업 수 = 플레이어 수+1인 7인/8인 특례에서는 마지막 선택자에게 초기 비공개 제외 카드도 후보로 제공. 남은 카드는 비공개 제외.
- 공개 제외 카드는 모든 참가자, 현재 후보 목록은 해당 선택자만. 선택 자체는 호출 전 비공개. 서버가 후보 순서/권한 검증.

## 능력 모델 및 콘텐츠 검증
`RoleDefinition { id, rank, labelKo, enabled, hooks, sourceRevision }`; `DistrictDefinition { id, type, baseCost, count, hooks, sourceRevision }`.
효과 등록소에 timing, 조건, targetSpec, cost, resolution, mandatory/optional, oncePerTurn/round/game, visibility 정책을 명시. 이름별 if문이 UI에 퍼지지 않게 엔진에 집중. 각 효과의 공식 원문 검증 체크리스트 작성 후 enabled=true. 공식 카드 텍스트를 그대로 복사하지 않는다.

| 기본 효과 | 구현 단위 및 대표 검증 |
|---|---|
| 암살자 | 호출 제어, 대상 순위, 스킵, 왕관 예외 |
| 도둑 | 대상 제한, 공개 순간 금화 이전 |
| 마술사 | 전체 손패 교환 또는 덱 순환, 비공개 뷰 갱신 |
| 왕 | 귀족 수입, 왕관 이전, 턴 스킵 시 예외 |
| 주교 | 종교 수입, 8번 능력 보호 및 무효화 |
| 상인 | 상업 수입, 추가 금화 |
| 건축가 | 추가 카드 및 해당 턴 건설 한도 3 |
| 장군 | 군사 수입, 비용 차감, 보호/완료 도시/카드 순환 |
| 예술가 (MVP 제안) | 장식된 건물 비용/점수 변경, 중복 장식 금지 |

나머지 18종은 GDD 카탈로그 순서로 등록하며, 마녀의 일시 중단/재개, 치안판사·협박범 비밀 마커와 응답, 스파이·마법사의 일시적 비밀 열람, 예언자 카드 분배, 왕관 변형, 건설 비용 변형·세금 및 점수 타이밍을 우선 검증한다. 특수 건물은 자원 단계/건설 비용·한도/보호·교환/턴 종료/최종 점수 등 훅으로 분류한다. **전체 27종 및 특수 30종의 카드별 완전한 능력 명세는 이 문서에 아직 없으며 검증된 데이터 구축이 P5의 필수 산출물이다.**

## 처리 순서와 불변식
건설 요청 → 소유 카드/중복/한도/비용/효과 확인 → 대체 비용 및 반응 프롬프트 → 최종 귀속/지불/세금 → 도시 완료 여부 및 이벤트 → 저장. 반응 중 다른 일반 행동 금지. 모든 효과 타이밍은 공식 규칙의 검증된 사례를 fixture로 고정한다. 금화 음수 금지, 카드 인스턴스 중복 금지, 덱/손패/도시/부착·버림 영역 보존, 유효한 단일 행동 주체, 필수 프롬프트가 남은 턴 종료 금지. 덱 부족 시 실제 판본 규칙 및 교착 안전 처리 검증; 임의 카드 생성 금지.

## RNG 및 타이머
서버 안전 난수에서 256비트 entropy 생성 후 `create({ entropy })`로 전달(필수). 상태에 seed를 남기지 않으며 `random`·`aiRandom`·`rng`·덱·타인 손패는 클라이언트 전송에서 제외. 32비트 seed만으로 만든 게임은 테스트 재현 전용. 예측 저항성 있는 결정적 RNG(예: 검증된 HMAC 기반 난수 스트림; 런타임 호환 테스트 필요), rejection sampling과 Fisher–Yates. 게임 RNG와 AI 선택 RNG 도메인 분리, 상태 저장, 공개 금지. 실제 경기와 테스트는 동일 엔진. 타이머는 턴당 90초 기본, 무제한 null. 직업 선택에도 동일 시간 적용 제안. 강제 반응 프롬프트 시간 배분은 별도 규칙 제안: 응답자의 시간 제한을 별도 적용하고 원 행동자 타이머 정지. pause/복구 시 잔여 시간 유지. 만료·재접속 경합은 controllerEpoch으로 중복 행동 차단.

## 종료
반응 단계 타이머(구현): 원 행동자의 잔여 시간을 보류하고 응답자에게 기본 제한 시간을 준 뒤, 원 행동자 복귀 시 보류한 시간을 복원. 상세 창은 타이머를 멈추지 않으며 시간 초과 시 창을 닫고 대리 행동.

최초 목표 도달 기록, 남은 호출 처리, 라운드 종료 후 점수 계산. 완료 도시의 보호는 각 능력 규칙에 반영. 특수 점수/유형 대체/동점 처리는 검증된 fixture로 계산. 경기 중 추정 점수 전송 금지. API와 DB 계약 참조.

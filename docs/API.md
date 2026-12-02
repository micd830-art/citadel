# API — HTTP 및 WebSocket 계약 초안

모든 경로는 `/api/v1` 기준. Zod 스키마와 서버 권한 검증을 함께 적용. 이하 이름·크기·오류 코드는 구현 제안이다.

## HTTP
| 메서드/경로 | 요청 | 응답/권한 |
|---|---|---|
| POST /guest | nickname | guestId, nickname + 세션 쿠키 |
| GET /me | 쿠키 | 게스트 또는 401 |
| PATCH /me | nickname | 변경값, 진행 중 변경 정책 검증 |
| POST /logout | 없음 | 쿠키 폐기, 진행 방은 AFK 처리 제안 |
| GET /rooms | cursor, limit | 공개 대기방만, 페이지 커서 |
| POST /rooms | title, settings | roomId, joinCode(방장) |
| POST /rooms/join | roomId 또는 code | 가입된 방, 정원/비공개 확인 |
| GET /rooms/:id | 없음 | 본인 멤버십 또는 공개 로비 요약 |
| GET /rooms/:id/ws | Upgrade | 인증+멤버십+Origin 후 WebSocket |
| GET /catalog | version | 공개 카드 정의(비공개 상태 없음) |
| GET /health | 없음 | 최소 상태, 비밀 정보 제외 |

공개방 입장 경로라도 비공개 roomId를 안다는 이유로 입장 허용 금지. 초대 코드는 서버 생성, 만료/재발급 및 rate limit 검증. URL 초대 링크의 코드를 입력 폼으로 전달 후 주소에서 제거(제안).

## 프로토콜
```ts
// client → server
interface CommandEnvelope {
  protocol: 1; requestId: string; roomId: string;
  gameId: string | null; expectedVersion: number;
  controllerEpoch?: number; type: string; payload: unknown;
}
// server → client: game state revision and per-view data
interface ViewMessage {
  type: 'snapshot'; roomId: string; gameId: string | null;
  version: number; serverTime: number; view: PlayerView;
}
```
ACK: `{type:'ack',requestId,version}`. ERROR: `{type:'error',requestId,code,message,retryable}`. 채팅/접속 알림은 독립 메시지, 게임 revision을 매번 증가시키지 않도록 별도 seq. 메시지당 16KB 제한 제안(서버 snapshot 크기는 별도 검증). 게임 명령은 서버가 추론한 actor 사용, payload의 actorId 신뢰 금지.

| 명령 | payload 핵심 | 권한 |
|---|---|---|
| ROOM_CONFIG | settings patch | 대기실 방장 |
| READY | ready | 본인 |
| AI_ADD / AI_REMOVE / AI_LEVEL | seat, level | 대기실 방장 |
| START | force, fillWithAI | 방장 |
| PICK_ROLE | roleId, promptId | 드래프트 담당 |
| CHOOSE_RESOURCE | gold/cards, promptId | 현재 행동자 |
| CHOOSE_DRAW | instanceIds, promptId | 후보 카드 수령자 |
| USE_ABILITY | abilityId, args, promptId | 합법 행동자 |
| BUILD | cardInstanceId, payment | 현재 행동자 |
| RESPOND_PROMPT | promptId, choice | 해당 응답자 |
| END_TURN | 없음 | 현재 행동자 |
| PAUSE / RESUME / ABORT | reason | 방장 |
| SET_DELEGATE / KICK / TRANSFER_HOST | seatId | 방장 |
| AWAY / RETURN / LEAVE | 없음 | 본인 |
| CHAT / EMOTE | text 또는 emoteId | 멤버 |
| REMATCH | reuse 또는 edit | 방장 |
| SYNC | lastVersion | 멤버 |

## 개인정보 분리
`PublicView`: 좌석, 닉네임, 공개 금화, 손패 수, 도시, 공개 직업 토큰/제외, 공개 효과, 왕관, 현재 단계/타이머. `PrivateView`: 자기 손패, 선택 직업, 현재 허용 후보, 개인 prompt, 규칙이 특정 플레이어에게 일시적으로 공개하는 정보(스파이/마법사 등). 타인의 시드, 덱 순서, 소유자 미공개 직업, 후보 카드, 비밀 마커 내용은 금지. 공개 효과 이벤트에도 비밀 ID를 포함하지 않는다. 도감 데이터는 별도 정적 정의.

## 실패·재접속
`UNAUTHORIZED`, `FORBIDDEN`, `ROOM_FULL`, `BAD_CONFIG`, `INVALID_ACTION`, `STALE_VERSION`, `DUPLICATE_CONFLICT`, `NOT_CONTROLLER`, `RATE_LIMITED`, `STORAGE_UNAVAILABLE`, `GAME_PAUSED`. 연결 시 최신 뷰 전송. 네트워크 실패는 동일 requestId로 재시도; 이미 처리한 명령의 receipt 반환, 새로운 ID로 자동 중복 실행 금지. 버전 불일치 시 sync 후 사용자가 다시 결정. 지수 백오프 0.5~15초 + jitter 제안. 운영 로그에 개인 payload 저장 금지.

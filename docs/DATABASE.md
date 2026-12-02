# DATABASE — 저장 구조 및 수명 주기

## D1 스키마 초안 (제안)
```sql
CREATE TABLE guests (
  guest_id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX idx_guest_seen ON guests(last_seen_at);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  guest_id TEXT NOT NULL REFERENCES guests(guest_id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);
CREATE INDEX idx_session_guest ON sessions(guest_id);
CREATE TABLE room_index (
  room_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  visibility TEXT NOT NULL CHECK(visibility IN ('public','private')),
  mode TEXT NOT NULL CHECK(mode IN ('online','solo','mixed')),
  status TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 2 AND 8),
  occupied INTEGER NOT NULL,
  revision INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER
);
CREATE INDEX idx_public_rooms ON room_index(visibility,status,updated_at);
```
시간은 UTC epoch ms, SQL prepared statement. 참가 코드 해시 및 권한은 DO 또는 별도 제한된 코드 매핑에서 관리(제안). D1 목록은 공개방 필터 후 반환, 비공개방 제목 및 코드 미노출. 활성 세션 확인과 last_seen 갱신은 적절히 배치(제안 10분 단위); 활성 방의 멤버십이 남아 있는 계정은 삭제 전에 검증.

## 방별 DO SQLite
```sql
CREATE TABLE snapshot (
  slot INTEGER PRIMARY KEY CHECK(slot=1),
  game_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  schema_version INTEGER NOT NULL,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE receipts (
  game_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  fingerprint TEXT NOT NULL,
  PRIMARY KEY(game_id,actor_id,request_id)
);
CREATE TABLE chat (
  seq INTEGER PRIMARY KEY,
  sender_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
```
스냅샷 payload: 방 설정, seat 및 연결/조작권 상태, 개인 손패, 공개 도시, 직업 소유/제외/선택 상태, 카드 덱 순서, 세금 풀/효과/보류 프롬프트, 라운드/턴, RNG 상태, ruleset/engine version, deadline 및 pause 잔여, 종료 결과. 일반 로그에 payload를 출력하지 않는다. 요청 receipt는 해당 경기 수명 동안 유지; 중복 ID 다른 payload는 거부. 채팅의 최근 100개 및 길이 500자 제한은 제안. 저장 트랜잭션 단위: 상태 + receipt, 채팅은 별도. 실패하면 클라이언트 성공 처리 금지.

## 보존 정책 (확정)
| 대상 | 기준 | 처리 |
|---|---|---|
| 빈 대기실 | 실제 유저 0명 이후 30분 | 방 및 색인 삭제 |
| 경기 중 실제 유저 전원 이탈 | 24시간 | 일시정지 후 만료 시 삭제 |
| 종료된 경기 결과 | 종료 후 1시간 | 결과 삭제, 방 유지 여부는 별도 상태로 결정 |
| 게스트 | 비활성 90일 | 세션/계정 삭제 |
| 정상 진행 | 실제 유저 접속 중 | 시간 만료 없음 |
| 환경 설정 | 브라우저 LocalStorage | 사용자가 삭제할 때까지 |

DO alarm에서 만료 조건을 재검증. D1 Cron(제안 하루 1회)으로 게스트 및 오래된 색인 정리. 삭제 재시도 가능, 다른 활성 방의 상태를 지우지 않음. 재경기 시 새 gameId로 snapshot 교체 및 이전 receipt 삭제, 채팅은 방 수명 동안 유지(제안). 영구 경기 결과/전적/리플레이 없음. 서버 복구용 최소 상태만 저장.

## 복구 및 마이그레이션
스키마 버전과 데이터 버전을 분리. 저장 전 검증, 읽기 시 파서 및 마이그레이션, 손상 발견 시 일시정지와 안내. DB 자체 장애 시 자동 복구가 보장되지는 않는다. 마이그레이션/이전 정상 snapshot 및 알람 복구를 staging에서 검증하고 비밀을 제외한 운영 진단만 수집.

# Citadel 온라인판

보드게임 시타델(2016판 규칙)을 친구들과 브라우저로 함께 하는 웹 게임입니다.
방을 만들고 코드나 링크를 보내면, 친구는 닉네임만 넣고 들어옵니다. 빈자리는 AI가 앉고, 혼자 AI와 하는 연습판도 들어 있습니다.

## 배포하기 (처음 한 번)

1. **Cloudflare 가입**: https://dash.cloudflare.com 에서 무료로 가입합니다.
2. **저장소 연결**: 대시보드에서 **Workers & Pages → Create → Import a repository**를 누르고 GitHub의 `citadel` 저장소를 고릅니다.
   - 빌드 명령은 비워 두고, 배포 명령은 기본값 `npx wrangler deploy` 그대로 둡니다.
3. **주소 공유**: 배포가 끝나면 `https://citadel.<계정 이름>.workers.dev` 같은 주소가 나옵니다. 이 주소를 친구들에게 보내면 됩니다.

이후로는 저장소에 새 코드가 올라올 때마다 자동으로 다시 배포됩니다.

### 설정

| 이름 | 값 | 뜻 |
|---|---|---|
| `ALLOW_HARD_AI` | `"0"` (기본) | 무료 플랜은 요청당 CPU 시간이 짧아 어려움 AI를 끕니다. Workers 유료 플랜이면 `wrangler.jsonc`에서 `"1"`로 바꿉니다. |

## 하는 법

- **친구와 방 만들기** → 방 코드(5글자)와 초대 링크가 나옵니다. 방장이 인원·AI 난이도·한 턴 시간을 정하고 **게임 시작**.
- 친구는 링크를 열거나 **코드로 들어가기**에 코드를 넣습니다.
- 채팅은 오른쪽 아래 **채팅** 버튼.
- **나가기 → 잠시 나가기**: 자리를 남겨 두고 나갑니다. 같은 브라우저에서 방명록의 ‘다시 들어가기’나 링크로 돌아옵니다.
- **나가기 → 종료**: 아예 나갑니다. 내 자리는 AI가 이어받고, 사람이 1명만 남으면 판이 끝납니다.
- 연결이 끊긴 사람의 차례는 한 턴 시간이 다 되면(무제한이면 45초 뒤) AI가 대신 둡니다.

## 구조

```
src/worker.js   진입점. /api/rooms 요청을 방으로 보내고, 나머지는 public/ 정적 파일
src/room.js     방 하나 = Durable Object 하나. 게임 상태의 유일한 원본, 행동 검증, AI, 시간 제한, 채팅
src/view.js     좌석별로 보여도 되는 정보만 만든다 (남의 손패·덱·비공개 직업은 보내지 않음)
src/engine.js   게임 규칙 엔진 (순수 함수)
client/         화면 소스 (style.css, ui.js)
public/         배포되는 화면 (npm run build 로 client/ + engine 에서 다시 만든다)
docs/           기획·규칙·설계 문서
test/           엔진 회귀 테스트, 정보 숨김 테스트
```

## 개발

```bash
npm install
npm run dev     # 화면을 다시 만들고 http://localhost:8787 에서 실행
npm test        # 엔진 테스트 15개 + 좌석별 정보 숨김 검사
npm run deploy  # 직접 배포할 때 (Cloudflare 로그인 필요)
```

`client/`를 고쳤다면 `npm run build`로 `public/index.html`을 다시 만든 뒤 함께 커밋하세요.

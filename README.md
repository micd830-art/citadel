# Citadel 온라인판

보드게임 시타델(2016판 규칙)을 친구들과 브라우저로 함께 하는 웹 게임입니다.
방을 만들고 코드나 링크를 보내면, 친구는 닉네임만 넣고 들어옵니다. 빈자리는 AI가 앉고, 혼자 AI와 하는 연습판도 들어 있습니다.

## 배포하기 (처음 한 번)

GitHub가 직접 Cloudflare에 배포합니다 (`.github/workflows/deploy.yml`).

1. **Cloudflare API 토큰 만들기**: Cloudflare 대시보드 오른쪽 위 프로필 → **My Profile → API Tokens → Create Token** → **Edit Cloudflare Workers** 템플릿의 **Use template** → Account Resources에서 내 계정 선택 → **Continue to summary → Create Token** → 나온 토큰을 복사합니다. (토큰은 다시 볼 수 없으니 바로 다음 단계에 붙여 넣으세요.)
2. **계정 ID 복사**: Cloudflare **Workers & Pages** 첫 화면 오른쪽의 **Account ID**를 복사합니다.
3. **GitHub에 비밀값 넣기**: 이 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서 두 개를 만듭니다.
   - `CLOUDFLARE_API_TOKEN` = 1번 토큰
   - `CLOUDFLARE_ACCOUNT_ID` = 2번 계정 ID
4. **배포 실행**: 저장소 **Actions → Deploy to Cloudflare → Run workflow**. 초록색 체크가 뜨면 `https://citadel.<계정 하위 도메인>.workers.dev` 에서 열립니다 (Cloudflare의 citadel Worker 화면에도 주소가 보입니다).

이후로는 `main`에 새 코드가 올라올 때마다 자동으로 다시 배포됩니다.
Cloudflare 대시보드에서 저장소를 연결해 둔 상태라면, 그쪽 연결(Settings → Build → Git repository)은 끊어 두어도 됩니다.

## 하는 법

- **방 만들기** → 방 코드(5글자)와 초대 링크가 나옵니다. 방장이 인원·AI 난이도·한 턴 시간을 정하고 **게임 시작**.
- 친구는 링크를 열거나 **코드로 들어가기**에 코드를 넣습니다.
- 채팅은 왼쪽 아래 채팅 줄. 누르면 그 판의 채팅을 모두 볼 수 있습니다.
- 위쪽 막대의 초시계는 판이 시작된 뒤 흐른 시간입니다(온라인은 서버 시각 기준이라 모두 같은 시간을 봅니다). 판이 끝나면 결과 화면에 전체 플레이 시간과 메달(2인 금, 3인 금·은, 4인 이상 금·은·동)이 나옵니다.
- 내 차례가 10초 남으면 시간 막대가 빨개지고, 기기의 한국어 음성으로 ‘십 … 일’을 센 뒤 0초에 ‘펑’ 하고 AI가 대신 둡니다. 그 전에 차례를 마치면 바로 멈춥니다. 설정에서 음성을 끌 수 있습니다.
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

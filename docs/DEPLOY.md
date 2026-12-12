# 배포 — Cloudflare Pages

So Far는 서버가 없는 정적 PWA라서 `npm run build`로 만든 `dist/` 폴더만 올리면 됩니다. 이 저장소는 GitHub Actions(`.github/workflows/deploy.yml`)로 Cloudflare Pages에 자동 배포합니다.

| 언제 | 무슨 일이 일어나나 | 주소 |
| --- | --- | --- |
| 모든 푸시·PR | `npm ci` → `npm test` → `npm run build` | — |
| `main`에 푸시(머지) | 운영 배포 | `https://<프로젝트>.pages.dev` |
| 그 밖의 브랜치에 푸시 | 미리보기 배포. 운영에는 영향 없음 | `https://<브랜치>.<프로젝트>.pages.dev` |

비밀값이 아직 없으면 테스트·빌드만 하고 배포 단계는 안내 메시지를 남긴 채 건너뜁니다.

## 처음 한 번 설정 (약 5분)

### 1. Cloudflare 계정 ID 확인
Cloudflare 대시보드에 로그인 → 오른쪽 위 계정 메뉴 또는 **Workers & Pages** 화면의 **Account ID**를 복사합니다.

### 2. API 토큰 만들기
1. Cloudflare 대시보드 → 오른쪽 위 프로필 → **My Profile → API Tokens → Create Token**
2. **Create Custom Token** 선택
3. 권한(Permissions): **Account · Cloudflare Pages · Edit** 하나만
4. 계정 범위(Account Resources): 본인 계정만
5. 만든 토큰을 복사합니다. 다시 볼 수 없으니 바로 다음 단계에 붙여넣으세요.

### 3. GitHub에 비밀값 등록
GitHub 저장소 → **Settings → Secrets and variables → Actions → New repository secret**

| 이름 | 값 |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | 2단계의 토큰 |
| `CLOUDFLARE_ACCOUNT_ID` | 1단계의 계정 ID |

선택: 프로젝트 이름을 `so-far`가 아닌 다른 이름으로 쓰려면 같은 화면의 **Variables** 탭에 `CF_PAGES_PROJECT`를 추가합니다.

### 4. 첫 배포
**Actions → Test and deploy → Run workflow**에서 `main`을 선택해 실행합니다. 첫 실행 때 Pages 프로젝트가 자동으로 만들어집니다. 끝나면 실행 요약(Summary)에 배포 주소가 표시됩니다. `so-far.pages.dev`가 이미 다른 사람의 이름이면 Cloudflare가 뒤에 문자를 붙인 주소를 줍니다.

### 5. (선택) 내 도메인 연결
Cloudflare 대시보드 → **Workers & Pages → so-far → Custom domains**에서 연결합니다.

## 주의: 기존 앱의 데이터는 자동으로 넘어오지 않습니다

사진과 달력은 서버가 아니라 **브라우저의 주소(도메인)별 저장소(IndexedDB)**에 저장됩니다. 지금 쓰는 `so-far-monthly.yongju5138.chatgpt.site`와 새 `*.pages.dev`는 서로 다른 주소라서, 새 주소에서 열면 달력이 비어 있습니다. 옮기려면:

1. 기존 주소에서 **설정 → 기록 백업**으로 백업 파일을 저장
2. 새 주소에서 **설정 → 백업에서 복원**

홈 화면에 추가한 앱 아이콘도 새 주소로 다시 추가해야 합니다. 주소를 여러 번 바꾸지 않도록, 오래 쓸 주소(내 도메인 포함)를 먼저 정하는 것을 권장합니다.

## 되돌리기
Cloudflare 대시보드 → **Workers & Pages → so-far → Deployments**에서 이전 배포의 **Rollback**을 누르면 즉시 이전 버전으로 돌아갑니다. 코드 쪽은 해당 커밋을 되돌리는 PR을 `main`에 머지합니다.

## 배포 전 확인
- UI를 바꿨다면 `src/sw.js`의 `CACHE` 버전을 올립니다. 그래야 이미 설치한 사용자도 새 화면을 받습니다.
- 미리보기 주소에서 먼저 확인한 뒤 `main`에 머지합니다.

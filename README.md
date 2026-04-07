# 로또 번호 생성기 (정적 웹사이트)

`docs/` 폴더의 정적 파일을 **GitHub Pages**로 배포하도록 구성되어 있습니다.

## 기능

- 1~45에서 **중복 없이 6개** 번호 생성
- 옵션으로 **보너스 번호 1개** 추가
- 옵션으로 **오름차순 정렬**
- 생성 결과 **복사**
- 생성 기록 **브라우저(LocalStorage) 저장** 및 초기화

## 로컬에서 실행

브라우저로 `docs/index.html`을 바로 열어도 동작합니다.

간단히 로컬 서버로 띄우고 싶으면(선택):

```bash
cd docs
python -m http.server 5173
```

그 후 `http://localhost:5173` 접속.

## GitHub Pages 배포

1. 이 폴더를 GitHub 저장소로 올립니다.
2. GitHub 저장소에서 **Settings → Pages**로 이동합니다.
3. **Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `main` (또는 사용하는 기본 브랜치)
   - Folder: **`/docs`**
4. 저장 후, 표시되는 Pages 주소로 접속합니다.

## 파일 구조

- `docs/index.html`: 메인 페이지
- `docs/assets/style.css`: 스타일
- `docs/assets/app.js`: 로직
- `docs/favicon.svg`: 파비콘


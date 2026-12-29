# 연쇄 가위바위보

문방구 앞 게임기에서 남아 있는 손에 도전합니다. 이긴 손이 남아 다음 사람과 붙습니다.

- 플레이: https://oddz.click/rps/
- 작업 메모: [docs/메모.md](docs/메모.md)
- 판정 테스트: `node game.test.js`
- 서버: `server/` (Cloudflare Workers + Durable Object)
  - 로컬: `server/`에서 `npx wrangler dev` 실행 후 화면을 localhost로 연다.
  - 배포: `npx wrangler login` 한 번, `npx wrangler deploy`, 나온 주소를 `game.js`의 `API`에 넣는다.

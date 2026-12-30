# AI 편집 지침

**이 공개 저장소가 위키의 원본이다.** 원고·규약·장부를 여기서 직접 편집하고 `main`에 커밋한다. 연극 DB는 [비공개 아카이브 저장소](https://github.com/belorin/performing-arts-archive-private)에만 두고, 공개하지 않을 원고는 이 저장소에 올리지 않는다. 2026-12-28 이전 이력은 비공개로 보존하며 이 저장소에 합치지 않는다.

이 저장소는 https://belorin.github.io 에 게시되는 공개 개인 위키다. 대화에서 얻은 지식을 주제별 원고로 집필하고 연결하며 갱신한다.

## 작업별 규칙

| 작업 | 읽을 문서 |
| --- | --- |
| 대화의 지식을 위키에 총합·증보 | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md) — 증보 규칙이 모두 들어 있다 |
| 위키 전체 정비 | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md) + [MAINTENANCE.md](./MAINTENANCE.md) |
| 기존 문서들을 엮는 종합(교차 종합·개념 길잡이·편집 비평) | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md) + [SYNTHESIS.md](./SYNTHESIS.md) |
| 대화 속 소설 본문의 보존, 위키 소설의 이어 쓰기·고치기 | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md) + [FICTION.md](./FICTION.md) |
| 증보 완료 후 AI 자율 논고 판단 | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md) 완료 뒤 [ESSAY.md](./ESSAY.md) |
| 독립 AI 저술 요청 | [WIKI_PROTOCOL.md](./WIKI_PROTOCOL.md)의 저술 원칙 + [ESSAY.md](./ESSAY.md) |
| 광주·전남 공연예술인 자료 수집·정정·검색 | [belorin/performing-arts-archive-private](https://github.com/belorin/performing-arts-archive-private)의 README.md 및 music-archive/ACTIONS.md에서 처리한다. 이곳의 music-archive/에는 새 사이트로 넘기는 이동 페이지만 있다. 원고·그림·편집 장부는 이 위키에서 관리한다. |
| 사이트·스크립트·워크플로 수정 | [README.md](./README.md)의 파일 구성과 생성물 설명 |
| 별도 자율 AI 공동체 실험판 설계·개발 | 설계 근거와 시간순 개발 기록은 [design/agent-commons/README.md](./design/agent-commons/README.md)(§13), 구현과 운영은 별도 저장소 [belorin/agent-commons](https://github.com/belorin/agent-commons) — 이 저장소에는 실험판의 코드·데이터를 넣지 않는다 |
| 위키 키트(기본형·파생 위키) 수정과 새 위키 생성 | 별도 저장소 [belorin/wiki-kit](https://github.com/belorin/wiki-kit)의 README.md |

## 어떤 작업에서도 지키는 것

- 본문의 정본은 `wiki/*.md`, 메타데이터의 정본은 `wiki/manifest.json`, 의미 관계의 정본은 `wiki/relations.json`, 달력의 정본은 `wiki/calendar.json`이다(정비 때만 추가).
- 생성물은 직접 쓰지 않는다: `notes.json`, `AI_INDEX.md`, `ai/*`, `llms.txt`, `editorial/map/*`, `editorial/maintenance/queue.md`. `main`에 커밋되면 GitHub Actions가 생성·검증·자동 커밋·배포한다.
- 위키 내용의 편집은 브랜치·PR 없이 `main`에 직접 커밋한다.
- 대화 원문·발췌·공유 URL·대화 ID, API 키·토큰·민감 정보를 저장소에 넣지 않는다(대화에서 나온 소설 본문을 작품으로 보존하는 것은 FICTION.md의 예외이고, 사용자가 올리라고 한 끓이기 실연 기록을 `humanities-lean/examples/`에 원문 그대로 보존하는 것도 예외다). AI 자율 논고(ESSAY.md)는 기존 지식 원고와 별개이며 AI의 해석을 사실 근거로 사용하지 않는다. 공개할 수 없는 내용은 제목도 기록하지 않는다.
- 사용자가 명시적으로 요청하지 않는 한 사이트 주소 `/#문서-id`와 `.nojekyll`을 유지한다.

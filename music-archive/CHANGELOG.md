# 아카이브 변경 이력

현재 규칙은 [README.md](README.md), 액션 계약은 [ACTIONS.md](ACTIONS.md)에 있다. 이 문서는 각 규칙이 언제, 왜 도입됐는지와 이관 기록을 남긴다. 2026-12-02 이전의 README는 버전별 절을 이어 붙이는 방식이었으며 그 원문은 Git 이력에서 볼 수 있다.

## 2026-12-02 — 단체 등록부 구조화와 극단·단체 연보

- 단체 213개가 이름·유형만 갖고, 소개(`profile`)는 출처마다 열쇠가 다른 원문 덩어리였다. 명칭 변경·분화·후신 관계, 대표 이력, 상주 공연장이 정형화되지 않아 단체 단위 질문에 답할 수 없었다.
- `ensembles.mjs` 검증기와 단체 등록부 필드(region, lifecycle, leadership, venue_links, wiki_ids, merged_ids), `catalog.ensemble_relations`(분화·후신·통합·하위 조직·연계·공동제작·인력 출신·동일 후보·별개)를 추가했다. 모든 항목은 근거 위치(evidence)를 요구한다.
- 기존 profile에서 지역·창단·대표(as_of)·예술감독 임기를 구조화 필드로 옮기고(profile 원문은 유지), 위키의 시립극단 제도사·민간 연극 생태계 원고에서 시립극단 창단·해단, 드라마스튜디오·아트컴퍼니원 창단과 창단자를 등록했다. 등록부의 동일성 미확인 메모와 공동제작 메모를 관계 10건으로 옮겼다. 첫 등록: 구조화 단체 38개, 연혁 19건, 대표·감독 15건, 공연장 연결 3건, 관계 10건.
- `ensemble-view.mjs`와 [극단·단체 연보](ensembles/) 화면, SQLite `ensemble_lifecycle`·`ensemble_leadership`·`ensemble_venue`·`ensemble_relation` 테이블, 액션 `updateEnsemble`·`addEnsembleEvent`·`addEnsembleRelation`을 추가했다. 명부·크레딧·경력 사건에서 대표·감독·운영 직책을 모아 "관측된 직책"으로 보여 준다(등록 임기가 아님).

## 2026-12-02 — 문서 재편

- README를 버전별 누적 기록에서 주제별 현재 규칙으로 다시 썼다. 에이전트 액션 계약은 ACTIONS.md로, 도입 경위와 이관 기록은 이 문서로 옮겼다. 규칙 내용은 바꾸지 않았다.

## 2026-12-02 — 탐색용 인물 묶음과 공연예술인 연보

- 인물 등록부가 비어 있고 person_id가 0건이라 사람 단위 질문(한 사람의 연보)에 답할 수 없었다. 동일인 연결 558쌍은 기록 쌍으로만 존재했다.
- `people.mjs`와 [공연예술인 연보](people/) 화면을 추가했다. 정본 확정 기준은 그대로 두고, 탐색용 묶음은 같은 이름·같은 분야까지 느슨하게 묶는 파생물로 매 배포 계산한다. 첫 계산: 기록 4,708건 → 묶음 2,002개(2건 이상 655개).

## 2026-12-02 — 분석 연구의 재사용과 실용적 증거 기준

- 등록 규칙과 분석 가정을 분리했다. 관계망 분석은 CI SQLite artifact를 쓰고, 잠정 연결과 예정 기준 공연을 기본 분석에 포함하며, 기존 발견(NET-06·07)을 재보고하지 않는다. 전수 confirmed 확보와 사후 개최 전수 확인을 하지 않기로 했다.

## 2026-12-01 — 지역 연극인 탐색용 느슨한 연결

- 광주 지역 제작의 같은 이름·연기 분야를 극단이 달라도 possible로 적극 등록하기로 했다. 알고리즘은 바꾸지 않고 직접 검토 장부를 늘렸다.

## 에이전트 액션 계층 (2026-11~12)

- **v1 — 데이터 조작의 압축.** AI가 전체 JSON 대신 선언형 액션 배열을 쓰고 CLI가 검색·중복 검사·manifest 등록·검증을 맡도록 했다. GitHub만 쓰는 에이전트용 요청 브랜치 워크플로를 함께 만들었다. 토큰 절감량은 같은 조사량의 비교로 추후 측정하기로 했다.
- **v2 — 연구 후보와 복합 등록.** 2026-12-01 실제 조사에서 연결 액션이 71개 중 47개를 차지한 것을 계기로 `suggestIdentityLinks`/`acceptIdentityLinks`, `registerPerformance`, `findResearchTasks`를 추가했다. 테스트에 복합 등록 재실행, 명부 범위 유지, 연결 제안, 명시 승인, distinct 보호, 오래된 토큰 거부, 압축 응답, 등록된 역추적 후보 제외를 추가했다. 액션 수와 모델 토큰은 다르므로 절감률은 실험 후 기록하기로 했다. 후보 탐색을 자동 확정·자동 승인으로 바꾸지 않는다.
- **v3 — 조사 문맥·시도 장부·안전한 보강.** `getResearchContext`, `suggestProductionMatches`, `recordResearchOutcome`, `appendNote`를 추가하고 모든 쓰기 batch가 임시 복사본에서 Node 검증과 SQLite 내보내기를 통과하게 했다. 소속 관측·사건 정형화는 사례가 쌓인 뒤 검토하기로 했다.
- **v4 — 최적화.** P0: 읽기 전용 batch의 실행 경로 분리와 metrics. P1: 문맥 재사용과 응답 예산(권고). P2: `goal_key`로 조사 목표 연속성. 이어서 "탐사 우선" 원칙을 보완해 재시도 기록·예산이 조사를 막지 않게 했다. P3(추천 도구)는 실제 시도 기록이 쌓일 때까지 보류. 설계는 [optimization-design.md](optimization-design.md).

## v0.8 — 자료·인용·회차 정본 독립

- `catalog.json`에 들어 있던 공연 회차를 `data/concerts/`로, 근거 URL을 `data/sources/`와 파일 내 인용으로 분리했다. 원칙: 근거는 복사하지 않고 참조한다.
- 기준 커밋 380357344f722ce7256ca902116f74d029e6b57d, 데이터 이동 전용 커밋 [2aa2fff](https://github.com/belorin/belorin.github.io/commit/2aa2fff7cfc7ea06a9393207f548489a3fcbf4f1). 그 이전 회차별 수정 이력은 catalog.json의 Git 기록에서 찾는다. CI의 `verify-v08-migration.mjs`가 이 이관을 계속 검증한다.
- 688회차, 제작 385개, 독립 회차 31개, 자료 179개, 인용 418개. catalog.json 828,907 → 147,433 bytes. 회차 순서·누락/null·출처·판정을 보존했고 명부·제작진·작품·단체·장소·역추적 원본은 그대로 두었다.
- 이관 때 모르는 자료 유형·열람일은 null로 두었고, 기존 주석 안의 URL은 원문 동치를 위해 문자열로 남겼다. 여러 자료에 걸친 일반 주장 모델은 서버 전환 때 설계할 과제로 남겼다.
- SQLite 비교에서 기존 논리 테이블 수량은 같고, 물리 파일을 담는 source_document만 파일 분리로 늘었다.
- **v0.8 보완 — 역추적 조사 현황 통합.** `reverse-review.json`과 배포 생성 통합 색인을 추가해 같은 조사 대상의 entry를 묶고 상태(registered/open/unreviewed/human/discarded)를 관리하게 했다.
- **자료 이용권과 철회.** 이용 제한 기록원 자료를 수집 대상에서 빼고 `withdrawn_source_ids`로 철회 ID를 보존하는 규칙을 추가했다. 신문 보도는 사실 선별·구조화 방식으로만 쓴다.

## v0.7 — 역추적 장부 독립 저장과 SQLite 스냅샷

- 역추적 장부를 catalog.json에서 `data/reverse-index/` 회차별 파일로 분리했다. 2026-11-30 이전 30개 회차의 원본 객체를 내용·순서 그대로 옮겼다.
- 당시에는 catalog가 1MiB에 다시 가까워지면 SQL 서버 이전을 먼저 검토하기로 했으나, v0.8의 자료·인용·회차 독립 재구성으로 이 방침을 대체했다.
- SQLite 변환기를 확장해 주요 컬럼, 개별 레코드 JSON, 역추적 회차, 동일인 연결, 모든 원본 바이트(`source_document`)를 담고 외래키·integrity_check·수량·원본 왕복 일치를 검사한 뒤 CI artifact(90일)로 제공했다.

## v0.6 — 공연장 레지스트리

- `catalog.venues`와 공간 동일성 원칙, 공연장 연구실 화면, `venue_*` SQLite 테이블, `test-venues.mjs`를 추가했다.

## v0.5 — 연극 연구실과 역추적 장부

- 연극 연구실 화면과 약력 역추적 장부(matching_cast·candidate·chronology_excludes_profile_match)를 추가했다. SQLite에 profile_work·reverse_entry·reverse_link·production_summary를 추가했다.
- 장기 목표로 제작 객체의 독립, 외부 수집과 중복 검사, 개인 연보와 제작 관계망을 적었다. 제작 객체 독립은 v0.8에서, 개인 연보는 2026-12-02 탐색용 인물 묶음으로 일부 실현됐다.
- v0.4~v0.5 사이에 약력 메모(profile_note), 경력 사건(career_events), 인간탐구 장부(H1/H2/H3), 광주소극장축제 조사 축을 도입했다.

## v0.4 — 인물 연결 계층

- `identity.mjs` 규칙 기반 자동 후보와 `identity-links.json` 판정 장부를 도입했다. 원본 명부 ID와 person_id는 수정하지 않는다는 원칙을 세웠다.

## v0.3 — 제작 크레딧

- `data/productions/`에 제작진·기관 조직 명부·협력업체 크레딧을 보존하고, 발레단 단원 소개를 membership snapshot으로, 공연별 객원 소개를 role_source로 등록하는 규칙과 제작 공통 명부(`applies_to_concert_ids`)를 추가했다.

## v0.2 — 발레·연극 확장

- `/music-archive/` 주소와 ID를 유지한 채 genre, production_id, session_number, time, 배역 기록, dancer·actor·stage_crew 분류, casting_scope를 추가했다.

## v0.1 — 프로그램북 명부 DB

- 2026년 프로그램북에서 시작했다. 초기 이관: 후반 시즌 74건, Nordic Echo 93건, 카메라타전남 67건, 광양시립합창단 36건, 전남대 합창단 49건. 합계 319개 명부 등장 기록, 공연 2건, 시즌 스냅샷 1건, 단체 4개.

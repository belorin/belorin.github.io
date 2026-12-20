# 광주·전남 공연예술인 아카이브

광주·전남 공연예술계의 공연과 사람을 공개 자료(프로그램북·공연 안내·보도·논문)로 기록하는 데이터베이스. 이 문서는 **현재 지켜야 할 규칙**만 담는다.

- 에이전트 액션 CLI와 GitHub 요청 계약: [ACTIONS.md](ACTIONS.md)
- 버전별 도입 경위·이관 기록·개정 이력: [CHANGELOG.md](CHANGELOG.md)
- 사람이 접근해야 하는 자료: [human-research.md](human-research.md) · 최적화 설계: [optimization-design.md](optimization-design.md)

위키 원고는 역사적 전사본·서술의 정본으로 보존하고, 구조화된 명부의 신규 등록·정정은 이 디렉터리의 JSON을 정본으로 한다. 위키 서술이 DB와 어긋나게 되면 함께 고친다. 별도 위키 문서로 수동 복제할 필요는 없다.

## 1. 정본과 파생물

| 경로 | 내용 | 성격 |
| --- | --- | --- |
| `data/catalog.json` | 단체(연혁·대표·관계 포함)·작품·장소·인물 등록부, 명부/제작 크레딧 ID 목록, 경력 사건, 각 manifest 포인터 | 정본 |
| `data/concerts/` | 제작별 회차·인용(`<production-id>.json`), 독립 회차(`standalone/<id>.json`), `index.json` | 정본 |
| `data/sources/` | 자료 레지스트리(`src-NNNNNN.json`), `index.json` | 정본 |
| `data/rosters/<id>.json` | 공연·시즌별 단체 명부 1개 | 정본 |
| `data/productions/<id>.json` | 제작진·기관 조직 명부·협력업체 크레딧 | 정본 |
| `data/identity-links.json` | 사람이 판정한 동일인 연결 장부 | 정본 |
| `data/reverse-index/` | 약력 역추적 조사 회차 장부 | 정본 |
| `data/reverse-review.json` | 역추적 후보의 통합 판정 | 정본 |
| `data/research-outcomes.json` | 조사 시도 장부(연구 상태이지 사실이 아님) | 정본 |
| `catalog.view.json`, `search-index.json`, `source-lookup.json`, `reverse-review.view.json`, `people.view.json`, `ensembles.view.json` | 배포 때 `build-catalog-view.mjs`가 생성 | 파생물 |
| SQLite (`export_sqlite.py`) | 요청 시 생성하는 분석용 관계형 스냅샷, 수동 CI artifact로 90일 보관 | 파생물 |

- 파생물은 Git에 커밋하지 않고 손으로 고치지 않으며, 정본 디렉터리에 쓰지 않는다.
- 쓰기 정본을 서버·DB로 옮기지 않는다. 옮길 때는 변경 이력·증분 쓰기·백업·스냅샷 발행 프로토콜을 먼저 설계하고 이중 쓰기를 금지한다.
- 주소 `/music-archive/`와 모든 JSON ID를 유지한다. `concert`는 역사적 필드명이며 모든 장르의 공연 회차를 뜻한다.

### 라즈베리 파이 실행 경로

느린 원인은 JSON 정본이 아니라 원격 요청마다 거치는 Actions 왕복이므로, 정본은 옮기지 않고 실행만 파이로 옮긴다. 경위와 측정은 [Raspberry Lab 개발 일지](../wiki/raspberry-lab-mcp-integration-log.md)에 있다.

- 파이는 `main`을 fast-forward로만 따라가는 작업본과, 그 커밋에서 `export_sqlite.py`로 만든 SQLite 스냅샷을 둔다. 스냅샷은 위 표의 SQLite와 같은 파생물이다. 직접 고치지 않고, 어긋나면 다시 만든다.
- Raspberry Lab MCP(`https://lab.kordle.kr/mcp`)의 읽기 도구 `archive_status`·`archive_find`·`archive_research_tasks`·`archive_sql`은 이 작업본의 읽기 액션과 스냅샷만 쓴다. 모든 결과에 `source_commit`을 붙이며, 최신 main이라는 보장은 `archive_status`의 `snapshot_current`로만 판단한다.
- 사실의 등록·정정은 지금처럼 액션 계약(로컬 CLI 또는 요청 브랜치)으로만 한다. 파이 스냅샷이나 다른 서버 DB에 사실을 쓰지 않는다. 파이에서의 쓰기는 인증된 쓰기 도구가 검증된 뒤 `batch --apply` → 검증 → 커밋·push (SQLite는 필요할 때만 재생성)의 한 흐름으로만 연다.
- SQLite는 필요한 시점에만 전체 재생성한다. GitHub의 일반 등록·PR·배포에서는 JSON 검증만 수행하고 분석용 DB를 만들지 않는다. 파이의 자동 재생성도 장기적으로 SQL 조회 시점 또는 명시적 요청으로 제한하며, 파이 운영 코드·스케줄 변경은 별도 적용 및 확인이 필요하다.
- DB를 정본으로 바꾸는 조건(전체 검증이 수십 초로 늘어남, 동시 쓰기 충돌이 잦음, 비공개 자료를 같은 구조로 다뤄야 함)이 생기면 위의 변경 이력·증분 쓰기·백업·스냅샷 발행 프로토콜을 먼저 설계한다. 그때도 액션 계약은 유지해 호출하는 쪽이 바뀌지 않게 한다.

## 2. ID와 정정

- 모든 ID는 안정 ID다. 한번 부여하면 바꾸거나 재사용하지 않는다. manifest의 ID 목록은 **끝에만 추가**한다(순서가 파생 ID를 보존한다). 단, 검증된 중복 제작은 `concerts/index.json`의 `merged_productions`에 원 ID·대표 ID·회차 대응·근거를 추가한 후 활성 목록에서 제외할 수 있다. 원본 파일과 인용은 유지하고 ID는 재사용하지 않는다.
- 정정과 추가는 삭제 대신 Git 이력과 안정 ID로 추적한다. 오기를 고쳐도 기록 ID는 유지한다.
- 목록 누락·중복·미등록 파일, 인용 참조 오류, 회차의 인라인 근거, `catalog.concerts` 배열 재삽입은 CI 오류다.
- 자료·회차·manifest 변경은 원자적인 한 커밋으로 저장한다. push 충돌 시 최신 main을 다시 읽어 재검증한다.

## 3. 공연 회차·자료·인용

근거는 복사하지 않고 참조한다.

- **자료(source)**: 문서의 URL·유형·열람일. 새 자료는 활성·철회 ID 전체의 최대 번호 다음 ID로 만들고 `sources/index.json`의 `source_ids` 끝에 추가한다. 같은 URL은 기존 ID를 재사용하고, 다른 URL은 동일 문서라는 별도 근거 없이 병합하지 않는다. 같은 URL의 내용이 바뀌면 새 인용에서 열람 시점과 변경 내용을 구별한다. 모르는 유형·열람일은 null로 두고 추측해 채우지 않는다.
- **인용(citation)**: 제작 파일 `citations` 배열의 파일 내 ID(`cite-001`). `evidence`의 키는 `source_url`, `venue_source`, `completion_source`, `time_source`, `ensemble_source`, `documentation_note`이며 근거 종류마다 다른 키를 쓴다. 값은 `{kind:"url",source_id}`, `{kind:"object",source_id,fields:{…}}`(fields에 url 없음), `{kind:"literal",value}` 중 하나다. 새 열람 시점은 `fields.accessed_on`이나 note에 적는다. 근거와 관찰을 실제로 공유하는 회차만 같은 인용을 쓰고, 기존 공유 인용을 제자리에서 고치지 않는다. 기존 주석 안의 URL은 원문 그대로 둔다.
- **회차(concert)**: 제작 파일의 `concerts` 배열. `citation_id`가 명시된 회차만 그 인용을 참조하며 제작 전체 근거를 자동 상속하지 않는다. 제작이 없는 회차는 `concerts/standalone/`에 저장하고 제작 ID를 만들지 않는다(정식 제작 크레딧 `data/productions/`와 다르다). 새 제작·독립 회차 ID는 `concerts/index.json`의 `production_ids`/`standalone_ids` 끝에, 회차 ID는 `concert_ids` 끝에 추가한다. 사실이 정정돼도 회차 ID는 유지한다.
- 공연 자체의 근거가 있으면 날짜 정밀도가 낮아도 등록한다. `date`는 사료가 확인한 범위의 `YYYY`, `YYYY-MM`, `YYYY-MM-DD` 중 하나. 연·월 단위는 `session_count_unknown:true`, 시각 없음으로 저장하며 실제 회차 수로 해석하지 않는다. 날짜를 임의로 1일로 채우지 않는다. 기간은 시작 앵커와 `documentation_note`의 범위를 보존한다. 새 근거로 정밀화할 때 기존 공연·회차 ID를 유지하고 출처를 보강한다. 연도도 미상인 경우는 조사 단서에 둔다. SQLite `concert_date_bounds`의 범위는 비교용 파생값이지 사료상 날짜가 아니다. `findResearchTasks`의 선택 항목 `missing_date`로 등록된 공연의 날짜 정밀화 대상을 조회한다.
- **공연 동일성은 여러 정보의 종합으로 판정한다.** 날짜 범위 중첩·정규화한 작품명·역사적 단체 ID·연출/제작진·공연장·행사명·정기공연 회차 등 이용 가능한 근거를 함께 검토한다. 고정된 필수 필드 수나 모든 정보의 완전 일치를 요구하지 않는다. 서로 보완되는 근거가 같은 제작 또는 일정임을 합리적으로 지지하면 기존 ID에 합치고 더 정밀한 날짜·누락 정보·출처를 반영한다. 명시적 상충도 오기·개칭·재공연·공동제작 등으로 설명 가능한지 검토하고, 상충한 원관측과 판단 근거를 보존한다. 실제로 다른 일정/제작이라는 근거가 있거나 동일성 판단이 어려울 때만 별도 기록 또는 후보로 관리한다. 날짜 범위 중첩은 동일 일자의 자동 확정이 아니라 통합 판단에 쓰는 양립 가능한 근거다. 출처가 여러 개라는 이유만으로 공연을 복제하지 않는다. 동일 제작과 별도 회차는 구별한다. 새로운 근거에 따라 판정은 재검토할 수 있다.
- `genre`: music(생략 시 기본)·theatre·musical·ballet·dance·performance 등. 동일 제작은 `production_id`로 묶고 `session_number`·`time`으로 회차를 구분한다.
- `performance_status`: 취소·연기·상충의 명시 근거가 없는 안내·포스터·프로그램북은 예정 기준으로 연구에 포함한다. `historical_schedule_unverified`는 부정 판정이 아니며, 모든 역사 공연의 사후 개최를 반복 확인하지 않는다. 명시 취소는 기본망에서 빼고 연기는 변경 일정과 대조한다. 미래 공연은 실제 개최 후 별도 확인하고 예정을 실제 출연과 혼동하지 않는다.
- 참여 단체가 확인됐지만 명부가 없으면 `ensemble_ids`에만 등록하고 개인 명부 미확보로 둔다. 빈 명부를 만들거나 다른 공연 명부를 복사하지 않는다. `ensemble_labels`에 당시 명칭을 보존할 수 있다. `source.wiki`가 null이면 DB 원본을 출처 열람 링크로 쓴다.

## 4. 명부와 출연 기록

- 명부는 원본 순서대로 개별 등장 기록(`records`)을 저장한다. 하나의 공연에 여러 단체 명부를 연결할 수 있다. `season`과 `concert_id` 중 하나만 둔다.
- `name`, `part`, `role`, `printed_mark`는 원본 전사에 근거한다. `role`이 null이면 미표기일 뿐 평단원 확정이 아니다. `category`(instrumentalist, chorister, accompanist, leadership, staff, dancer, actor, stage_crew)는 집계용 구분이다.
- 직책 기호의 의미는 책자마다 다르다. 원본 범례는 `source.legend`, 원본 기호·직책은 `record.source_mark`/`source_role`에 보존하고 `role`은 검색용 표준 직책으로 쓴다(예: 2026-03-20 책자의 `+`는 객원이며 후반 시즌의 객원차석과 다르다).
- 발레·연극의 배역은 `part`에 원문대로 기록하고 직책과 구별한다. 한 사람이 여러 배역을 맡으면 각각 기록한다. 여러 회차 공통 배역표는 각 회차에 전사하되 `casting_scope=all_sessions`를 남긴다.
- 회차 구분 없는 제작 공통 명부(오케스트라 등)는 roster 하나로 저장하고 `applies_to_concert_ids`로 적용 회차를 연결한다. `concert_id`는 첫 회차 앵커이며 개별 출연을 뜻하지 않는다. 총 등장 건수는 중복 합산하지 않는다.
- **시즌 명부·단원 소개는 소속 스냅샷**이지 공연 참여가 아니다. 단원 소개는 `source.type=booklet_membership_snapshot`과 `source.production_id`로 출처 제작을 잇고, 수석단원/차석단원/상임단원/비상임단원을 원문대로 `role`에 쓰며 계약 형태를 추정하지 않는다. 객원은 소속 스냅샷에 합산하지 않고, 별도 객원 소개가 있으면 기존 캐스팅 기록의 `role`/`role_source`를 보완한다. 약칭은 `cast_name_aliases`에 명시한다.
- `attendance` 기본값은 `unverified`이며 부정 판정이 아니다. 명부 기재 인원, 실제 무대 출연 인원, 고유 인물 수를 구별한다. 사용자 검수는 전사 정확성의 확인이지 출연 확인이 아니다.
- 온라인 공개 출연 명단도 등록한다. `source.url`, `accessed_on`, `type`을 남기고 기관 공식 자료를 우선하며, 없으면 언론·공연 정보 사이트를 쓴다. 악기·직책이 명시되지 않으면 다른 명부를 근거로 확정하지 않는다.
- 명부 출처에는 책자명·페이지(미확인 null)·관련 위키 ID·`transcription_review`(pending/source_reviewed/user_reviewed)를 남긴다.

## 5. 제작 크레딧·약력·경력 사건

- `catalog.production_credit_ids`에 등록하고 `data/productions/<id>.json`에 저장한다. `scope=production`은 프로젝트 크레딧, `organization_roster`는 책자 시점 기관 명부(실제 참여 아님). `entity_type`은 person/vendor/ensemble이며 공연단체는 `ensemble_id`로 연결한다. 같은 사람의 복수 직책은 별개 크레딧으로 둔다. 제작 크레딧은 출연 명부와 분리 집계한다. `title`은 필수다.
- 동일 기관 명부가 다른 책자에 다시 나오면 `supplementary_sources`에서 기존 크레딧 ID를 참조한다. 별도 객원 소개 페이지의 분류는 `guest_cast`에 보존한다. 제작 파일 내 동일인 후보는 `related_credit_candidates`에 둔다.
- 프로그램북 전문 약력은 해당 기록의 `profile_note`(source.label/page, transcription_review, works{genre,title}, awards, affiliations, notes)로 보존하고 배역 출처는 `role_source`에 둔다. 약력의 과거 작품은 일시·단체 확인 전 공연·출연 기록으로 만들지 않고, 약력 일치만으로 동일인을 확정하지 않는다. 판독이 불확실하거나 잘린 제목은 보정하지 않고 notes에 표시한다. 상충 직책은 `printed_role`과 notes로 병존시킨다.
- `catalog.career_events`: 날짜·단체·파트·사건 종류·근속 연수·출처·명부 연결 후보. 사용자 전달 사건은 공개 자료 검증과 구별하고 정확한 입단일·효력일을 추정하지 않는다. 기존 명부는 고치지 않는다.
- 단체 소개 원문은 출처와 시점이 붙은 `ensemble.profile`에 보존하고, 창단·대표·관계 같은 구조화 정보는 6절의 단체 등록부 필드에 둔다.
- 공개 공연 자료에 필요한 이름·파트·직책만 기록하고 사적 정보나 사진 원본은 저장하지 않는다. 어린이 객원은 공개 프로그램의 배역과 객원 구분 외에는 저장하지 않는다.

## 6. 단체 등록부

`catalog.ensembles`는 단체의 안정 ID와 이름·유형에 더해 아래 구조화 필드를 둔다. 모두 선택 필드이며, `profile`은 출처 소개의 원문 전사로 그대로 보존한다(구조화 필드는 profile을 고쳐 쓰지 않는다). 검증은 `ensembles.mjs`.

- `region`(활동 지역), `aliases`, `wiki_ids`(관련 위키 문서 ID), `merged_ids`.
- `lifecycle`: `{event, date, name?, status?, note?, evidence}`. event는 founded/dissolved/refounded/renamed/suspended/resumed. 날짜는 확인된 정밀도까지만(`YYYY`, `YYYY-MM`, `YYYY-MM-DD`), 모르면 null. 명칭 변경은 `renamed`와 새 `name`으로 남기고 ID는 유지한다.
- `leadership`: `{name, role, from?, to?, as_of?, ordinal?, status?, note?, evidence}`. 임기를 알면 from/to, 특정 시점의 기재만 알면 as_of. 출처 시점의 기재를 임기로 늘려 쓰지 않는다.
- `venue_links`: `{venue_id, role(resident/operated/base), from?, to?, status?, note?, evidence}`.
- `evidence`는 정확히 하나의 위치를 가진 객체 배열이다: `source_id`(자료 레지스트리), `wiki`(위키 문서 ID), `roster_id`, `production_id`, `ensemble`(그 단체 항목의 profile·note), `label`(인쇄물 표기, `page` 선택). URL은 직접 쓰지 않고 자료 레지스트리나 위키를 거친다.
- `status`: confirmed(교차 확인), reported(자료 기재, 기본), candidate(단서). 단체 자체 소개는 reported다.

`catalog.ensemble_relations`는 단체 간 관계 `{id, type, a, b, status, date?, note?, evidence}`이다. ID는 `er-NNNN`으로 끝에만 추가한다.

| type | 뜻 (a → b) |
| --- | --- |
| `split_from` | a가 b에서 분화했다 |
| `successor_of` | a가 b의 후신이다 |
| `merged_into` | a가 b로 통합됐다 |
| `part_of` | a가 b의 하위 조직이다 |
| `affiliated_with` | a가 b(학교·기관 등)에 소속·연계돼 있다 |
| `co_production_of` | 제작 단위 a에 b가 공동제작으로 참여했다 |
| `personnel_origin` | a의 주요 인력(창단자 등)이 b 출신이다. 조직 계승이 아니다 |
| `possibly_same` | 같은 조직일 수 있다(대칭, 보통 candidate) |
| `distinct_from` | 별개 조직이다(대칭) |

- **단체 동일성**: 명칭·대표·운영 방식 변경, 해단 후 재창단만으로 새 ID를 만들지 않는다(lifecycle로 기록). 같은 조직의 중복 ID가 확인되면 대표 ID로 이관하고 `merged_ids`에 보존한다. 확인 전에는 `possibly_same`으로 두고 병합하지 않는다. 같은 이름·같은 사람이 이끈다는 것만으로 조직 계승을 확정하지 않는다.
- 제작 단위 출연진(`project_cast`)은 상설 단체가 아니다. 참여 극단은 `co_production_of`로 잇는다.
- [극단·단체 연보](ensembles/)는 등록부와 공연·명부·크레딧·인물 묶음을 단체별로 모은 파생물(`ensemble-view.mjs`, `ensembles.view.json`)이다. **관측된 대표·감독·운영 직책**은 명부(leadership 등), 단일 단체 제작의 크레딧, 기관 명부, 경력 사건에서 모은 것이며 등록된 임기가 아니다. 확인되면 `leadership`에 등록한다.

## 7. 동일인 판단과 인물 연보

세 층을 구별한다.

1. **자동 후보** (`identity.mjs`): 규칙 기반 등급이지 확률이 아니다. 같은 단체 안의 이름·분야 일치는 likely, 다른 단체의 이름·악기 계열 일치는 possible. 바이올린 I/II/악장, 팀파니/타악기, 트롬본/베이스트롬본은 같은 계열로 비교하되 원본 파트는 유지한다. 무용·연기와 운영·지휘 직책은 같은 단체 안에서만 자동 연결하고, 어린이 객원은 같은 제작 범위로 제한한다. 악기 미확인·이름만 일치는 조사 대상으로만 표시한다. 제작진·업체 크레딧은 자동 연결 대상이 아니다.
2. **판정 장부** (`identity-links.json`): 기록 ID 쌍의 `a, b, status, reason, evidence`. status는 possible/likely/confirmed/distinct. `distinct`는 자동 연결을 차단한다. `confirmed`는 공개 전문 활동 자료 근거가 필요하고 전이적으로 확정하지 않는다. 기존 판정을 덮어쓰지 않으며, 원문을 고치지 않고 장부만 고쳐 연결을 취소할 수 있다. 외부 약력의 이름·분야 일치는 후보 근거일 뿐 그 공연의 출연 증명이 아니다.
   - 광주 지역 제작의 같은 이름·연기 분야는 극단이 달라도 possible로 적극 등록한다. 활동 시기·약력 작품·반복 협업이 교차하면 likely로 올린다. 외지 동명, 미성년자, 직능 상충, 연대 불일치는 제외하거나 따로 검토한다.
   - 정본 `person_id`는 동일인이 확인되기 전까지 null이다. 확인된 동일인만 `catalog.persons`에 안정 ID로 등록한다. 모든 인물의 confirmed를 확보하려는 전수 조사는 하지 않는다.
3. **탐색용 인물 묶음** ([공연예술인 연보](people/), `people.mjs`): 배포 때 `people.view.json`으로 새로 계산하는 파생물이다. 일부러 느슨하게 묶으며 정본 person_id·동일인 확정·실제 출연이 아니다.
   - 묶는 근거: 1·2층의 직접 연결(확인·유력·추정), `related_credit_candidates`, 그리고 같은 이름(공백 무시)·같은 분야(연극·뮤지컬/음악/무용/기타). 단체가 달라도 묶고, 배우와 같은 이름의 연출·작가 크레딧도 같은 분야면 묶는다.
   - 묶지 않는 경우: distinct, 어린이·청소년 객원(명시 연결만), 악기 계열이 다른 연주자, 원작자 크레딧, 다른 제작에 같은 날짜·시각으로 나온 기록(동명이인 신호로 분리하고 표시). 인쇄된 구분 기호(서주희¹/서주희²)는 다른 이름으로 본다.
   - 화면은 묶음 근거 건수와 검토 표시(45년 이상 활동, 이름 일치만으로 여러 단체 연결, 동시간 분리)를 보여 준다. 약력 작품은 날짜가 없어 연보와 분리한다.
   - 잘못 묶이면 해당 기록 쌍을 장부에 distinct로, 놓친 연결은 possible/likely로 기록한다. 다음 배포부터 반영된다. 묶음 ID(`pg-<가장 앞선 기록 ID>`)는 구성원에 따라 바뀌므로 외부 인용용 안정 ID로 쓰지 않는다.

## 8. 공연장

- `catalog.venues`: id, parent_id, kind, aliases, name_history, address, latitude/longitude, opened_on/closed_on(확인된 정밀도만), seat_capacity, sources. `concert.venue`는 원문 표기(누락 시 확인된 출처로 보완), `venue_ids`는 실제 장소 객체 배열이다.
- 여러 공간을 명시한 공연은 복수 연결하고, 상위 공간 집계는 공연 ID로 중복 제거한다. 세부 홀이 불명확하면 시설 수준으로만 연결한다. 빈 `venue_ids`는 허용하며 근거는 `venue_source`에 둔다. 신규 장소는 기존 별칭·주소·연혁과 대조한 뒤 등록한다.
- 근거 없는 좌표·객석·개폐관 시기는 null로 두고 현재 규모를 과거에 소급하지 않는다. 폐관·명칭 변경 때도 기존 ID와 공연 표기를 유지한다.
- **공간 동일성**은 물리적 공연 공간의 연속성으로 판단한다. 명칭·운영 주체 변경, 개보수·재개관, 객석 변경만으로 새 ID를 만들지 않는다. 같은 공간의 중복 ID는 대표 ID로 이관하고 `merged_ids`에 보존한다. 회관명과 공연장명이 단일 공간이면 통합하고, 같은 시설 안의 다른 무대(대극장/소극장)는 별도 ID로 둔다. 불명확하면 병합하지 않는다.

## 9. 약력 역추적과 조사 상태

- `data/reverse-index/index.json`의 `batch_ids`와 회차별 `<batch-id>.json`이 정본이다. 새 회차는 `batch_ids` 끝에 추가하고 같은 커밋에 파일을 만든다. 기존 회차는 해당 파일만 고치되 ID·순서는 바꾸지 않는다(entry ID가 묶음 ID·종류·순번의 파생 키다). `catalog.profile_reverse_index`는 고정 포인터이며 batches를 다시 넣지 않는다.
- 회차 내용: `source_roster_ids`, `excluded_roster_ids`, `productions`(production_id·일정 출처·명부 출처·roster_id·links), `unresolved_leads`(기간·출처·후보 관계). 링크 상태는 다음과 같다.
  - `matching_cast`: 약력의 인명·작품과 다른 제작 공개 명부의 이름이 일치. `target_record_id`로 잇되 동일인·출연 확정 아님.
  - `candidate`: 약력 작품과 공연 자료의 연결 후보. 정규 명부·통계에 합산하지 않는다.
  - `chronology_excludes_profile_match`: 후보 공연이 약력 작성보다 나중이라 출처가 될 수 없음.
  - 약력 시점 이전의 제작만 후보로 본다. 제작 기간만 아는 기록과 시각 미확인 일정은 정확한 회차 수와 구별한다. `recheck_leads`, `schedule_supplements`는 조사 메모이며 인물 연결 근거가 아니다.
- `data/reverse-review.json`: 같은 조사 대상의 entry ID 묶음과 남은 과제. 원본 entry·링크는 삭제하거나 합치지 않는다. 해결되면 근거 entry ID와 정본 production_id를 연결한다. 상태:
  - `registered`: 일정·편성이 정본에 반영됨(모든 명부·출연 확인은 아님)
  - `open`: 묶었으나 미해결 · `unreviewed`: 아직 검토 전
  - `human`: 인간탐구로 이관(`human_category` H1/H2/H3 필수) · `discarded`: 범위 밖·근거 부족 등으로 폐기
  - human·discarded는 일반 조회에서 제외하되 새 자료가 생기면 open으로 되돌릴 수 있다. 다른 연도·제작·대회를 제목만으로 합치지 않는다. 새 조사 전에 [통합 색인](https://belorin.github.io/music-archive/data/reverse-review.view.json)에서 상태를 확인하고, 이미 등록된 후보는 남은 과제만 조사한다. 통합 색인은 같은 내용·링크를 한 번만 세되 원본 entry ID와 링크 순번을 모두 참조하며, CI가 모든 원본 entry·링크의 참조 수와 대상 제작의 존재를 검사한다.
- `data/research-outcomes.json`: 조사 시도 기록(검색어·결과·재시도 권고). 기억과 참고 자료일 뿐 조사 금지 규칙이 아니며, 실패는 자료 부재의 확정이 아니다.
- `data/source-reviews.json`: 출처별 열람 범위, 발견 단서 및 정본 연결의 누적 기록. [출처 리뷰 액션](ACTIONS.md#출처-열람단서-기억-2026-12-06)으로 관련 자료만 조회한다. 발견한 사실과 미등록 단서는 조사 종료 전에 정본 또는 해당 장부에 남기고 main 병합 여부를 확인한다. 재조사 제한은 없다.
- 인간탐구: AI가 접근하지 못한 자료는 [human-research.md](human-research.md)에 H1(디지털 접근: 링크·필요한 페이지·실패 이유), H2(문헌·신문·잡지: 소장처, 방문별로 묶음), H3(사실상 입수 불가: 비활성, 반복 검색 제외)로 분류한다. 이미 확인한 원본은 재요청하지 않고, 원본 이미지는 저장하지 않으며, 완료 요청은 삭제한다. 일상 조사에서 장부 전체를 읽지 않는다.

## 10. 자료 이용권

- 이용조건이 불명확하거나 무단 복제·전송·배포 금지가 명시된 기록원 자료는 정본·위키·역추적 장부의 수집·인용 대상에서 빼고, 링크도 남기지 않는다. 독립적으로 확인된 허용 자료만 등록한다.
- 권리상 철회가 필요한 자료는 `sources/index.json`의 `withdrawn_source_ids`에 ID를 보존하고 `source_ids`와 자료 파일에서 뺀다. 철회 ID는 재사용하지 않는다. 관련 인용·명부·파생 분석도 함께 정정한다. Git 이력·이전 배포의 정리는 권한과 범위를 확인해 처리한다.
- 신문 보도는 기사 원문·이미지 복제나 명부의 기계적 전재가 아니라, 공연·인물·일자·역할 같은 사실을 선별해 구조화하고 출처를 남기는 방식으로 쓴다.

## 11. 조사 축과 분석 연구

- **광주소극장축제**(1998~): 시립극단과 별개의 민간 공연예술 조사 축. `series_number`에 `제N회 광주소극장축제`를 기록하고 협력극장 공연·초청작·기간 앵커는 documentation_note에 적는다. 장르를 연극으로 일괄 분류하지 않으며 공식 편성표의 내부 상충과 개별 개최 확인을 구별한다. 연도별 자료원과 미해결 단서는 작업 메모에 둔다.
- **분석 연구**는 등록 규칙과 분석 가정을 분리한다.
  - 대규모 관계망 분석은 필요할 때 main에서 `Performing arts archive validation`을 수동 실행(`export_sqlite=true`)하여 해당 커밋의 SQLite artifact를 생성하거나, 같은 SHA로 이미 생성한 artifact를 재사용한다. GitHub 도구만 쓰는 에이전트는 ACTIONS.md의 SQLite 요청 브랜치 방식으로도 생성할 수 있다. `archive_metadata.source_commit`·스키마·입력 해시를 먼저 확인하고 정본 JSON을 하나씩 읽지 않는다.
  - 이름·지역·시기·직능 맥락의 잠정 연결을 쓰되 등급과 distinct를 보존하고, 동명 충돌은 분리한다. 결론을 바꾸는 연결만 검증 우선순위로 삼는다. 분석 가정으로 정본 판정을 덮어쓰지 않는다.
  - 공동 제작을 회차·레퍼토리·소속·기관 직책과 구별하고, 심사·수상·지원은 별도 층으로 둔다. 심사위원을 공동 제작자로 세지 않는다.
  - 기존 발견은 [연결망 분석 장부](../wiki/gwangju-theatre-social-network-analysis.md)와 [극단 생태계](../wiki/gwangju-small-theatre-ecology.md)의 분석 ID·발견 키로 확인하고 재보고하지 않는다(예: NET-07에서 재확인된 NET-06-A 2022년까지 5각형, NET-06-B 2026년까지 3각형). 새 제작·직능·기관·소속 변화나 반증이 있을 때만 발전시킨다. 연구 결과는 위키, 사실·근거는 DB, 인간 접근 자료는 인간탐구 장부에 둔다.
  - 계산 결과는 입력 SHA, 필터·단위·가중치, 코드·시드·원시 결과, 발견 키와 상태를 남긴다. 같은 입력·질문은 기존 결과를 재사용하고, 전체 재실행은 질문 변화·새 데이터·재현 검증·오류 수정이 있을 때 한다.
- 탐사가 우선이다. 과제 목록·재시도 기록·응답 예산은 참고 도구이며, 예상 밖의 인물·극단·시대·출처가 나오면 범위를 자유롭게 넓힌다. 출처 검증·동일인 승인·쓰기 검증·자료 이용권 규칙은 그대로 지킨다.

## 12. 등록 절차

1. 공개 자료를 확인하고 [자료 URL 색인](https://belorin.github.io/music-archive/data/source-lookup.json)과 최신 main의 `sources/`에서 기존 source ID를 찾는다.
2. [검색 색인](https://belorin.github.io/music-archive/data/search-index.json)으로 제작·작품·단체·인명 후보와 파일 경로를 찾는다. 배포 시점 파생본이므로 최신 main 원본과 대조한다. 이름 일치는 동일인 확정이 아니다.
3. 프로그램북이면 원본 전사 → 검수 상태 명시 → 기존 공연 ID 확인 → 단체별 명부 추가 → `catalog.roster_ids` 등록. 미확인 항목은 null로 둔다.
4. 명부·크레딧·작품·단체(연혁·대표·관계 포함)·공연장 등록부가 바뀔 때만 `catalog.json`을 고친다.
5. 가능하면 [ACTIONS.md](ACTIONS.md)의 액션 CLI로 등록한다(중복 검사·manifest 등록·검증을 대신 한다).
6. 검증 후 커밋하고 CI를 확인한다.

```sh
node music-archive/validate.mjs
node music-archive/test-catalog-loader.mjs
node music-archive/test-identity.mjs
node music-archive/test-people.mjs
node music-archive/test-ensembles.mjs
node music-archive/test-reverse-index.mjs
node music-archive/test-venues.mjs
python3 music-archive/export_sqlite.py /tmp/music-archive.sqlite # SQL 분석 또는 exporter 검증이 필요할 때만
node music-archive/build-catalog-view.mjs /tmp/archive-view   # 파생물 미리보기
```

## 13. 화면과 읽기 경로

- [통합 검색](./): 이름·파트·단체·공연·시즌·직책·출처 검색, 동일인 후보와 단체 관계망(확인만/유력 이상/추정 이상). 단체 쌍별 후보 수는 이름·분야 조합의 중복 제거 값이지 고유 인물 수가 아니다.
- [공연예술인 연보](people/): 탐색용 인물 묶음과 연도별 연보.
- [극단·단체 연보](ensembles/): 단체별 연혁·대표·관계·제작·함께한 사람.
- [연극 연구실](theatre/): 제작 단위 일정과 약력 역추적 근거. 역추적 장부는 이 화면·검증기·SQLite 내보내기에서만 `reverse-loader.mjs`로 읽는다.
- [공연장 연구실](venues/): 공간 연혁과 공연 목록.
- 브라우저는 배포된 `catalog.view.json`·`people.view.json`·`ensembles.view.json`을 우선 쓰고, 없으면(로컬 개발) 원본 파일에서 복원한다. 파생물이 손상되면 조용히 대체하지 않고 오류로 본다. HTTP로 열어야 한다.
- `catalog-loader.mjs`·`catalog-fs.mjs`와 Python `catalog_loader.py`는 같은 읽기 계약을 구현한다. SQLite는 관계형 테이블(공연·명부·크레딧·장소·동일인 연결, profile_work·reverse_entry·reverse_link·production_summary 등)과 함께 모든 `data/**/*.json` 원본 바이트를 `source_document`에 보존한다. `profile_work`는 출연 사실이 아니다.

### 중복 제작 통합

활성 공연 수는 `concerts/index.json`의 `concert_ids` 길이이며, `merged_productions`의 퇴역 ID는 집계에서 제외한다. 통합 전 원본 파일은 같은 경로에 남고, 대표 제작의 인용에 출처를 보강한다. 공개 read model과 연구 조회에는 `production_aliases` 및 `concert_aliases`를 제공한다. 대표에 이미 동일한 인명·직책이 있는 보조 크레딧은 원본 파일로 보존하고 활성 크레딧 목록에서 제외한다. 새로운 통합은 출연명부·제작 크레딧·인용·참조를 먼저 검토한다. 지역 예선과 전국 본선 및 확인된 재공연은 통합하지 않는다.

## 출처에 적힌 작품과 공연 일정

제작은 같은 무대화에 속하는 공연을 묶는다. 공연은 날짜와 시각으로 구분하는 회차다. 회차 수를 모르면 확인한 날짜 정밀도에 맞춰 대표 일정 하나에 `session_count_unknown`을 표시한다. 따라서 공연 수는 실제 상연 횟수와 다를 수 있다.

`data/sources/src-*.json`의 `work_citations`는 약력·작품 목록과 취소·연기 공지의 표기를 출처에 귀속한다. `works`의 인명과 배역은 문헌에 나온 표현이다. 사람이나 공연에 자동 연결하지 않으며 명부·크레딧·공연 수에 포함하지 않는다. `additional_source_ids`는 같은 검토 범위의 대조 자료이며 각 개별 표기의 근거는 `evidence_levels`와 함께 확인한다. `notice_status`는 취소 또는 연기 공지에만 있다. SQLite 내보내기의 `source_work_citation` 뷰와 `findSourceWorks`로 검색한다.

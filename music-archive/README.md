# 광주·전남 공연예술인 아카이브 v0.8

2026년 프로그램북에서 시작하는 공개 명부 데이터베이스. 기존 위키 원고는 역사적 전사본으로 보존하며, 구조화된 명부의 신규 등록·정정은 이 디렉터리의 JSON을 기준으로 한다. 위키의 서술·해설은 기존 원고 정본을 따른다.

## 구조와 등록 규칙

- data/catalog.json: 단체·작품·장소·명부 색인·검증된 인물 ID 및 정본 공연/자료 manifest 포인터. 실제 회차는 data/concerts/, 근거 자료는 data/sources/에 저장한다(v0.8).
- data/rosters/<id>.json: 시즌 또는 공연별 단체 명부 1개. 원본 순서대로 개별 등장 기록을 저장한다. record.id는 한번 부여하면 변경하거나 재사용하지 않는다.
- 하나의 공연에 여러 단체 명부를 연결할 수 있다. 날짜를 모르면 추정 날짜를 입력하지 않는다. 날짜가 확인되면 공연 등록.
- records의 name, part, role, printed_mark는 원본 전사에 근거한다. role이 null이면 미표기이지 평단원 확정이 아니다. category는 집계용 구분이다.
- person_id는 동일인이 확인되기 전까지 null. 이름·파트의 일치는 검색 후보이며 자동 병합하지 않는다. 확인된 동일인에만 별도 안정 ID를 부여하고 레지스트리에 등록한다. 오기 정정 시 기록 ID는 유지한다.
- 시즌 명부는 소속 표기의 스냅샷이며 실제 공연 참여가 아니다. attendance는 기본 unverified. 명부의 기재 인원과 실제 무대 출연 인원 및 고유 인물 수를 구별한다.
- 소스에 책자명, 페이지(미확인은 null), 관련 위키 ID, 전사 검수 상태를 남긴다. 공개된 공연 자료에 필요한 이름·파트·직책만 기록하고 사적 정보나 사진 원본은 추가하지 않는다.
- 새 프로그램북 등록: 원본 전사 → 사용자 검수 상태 명시 → 기존 공연 ID 확인 → 단체별 명부 추가 → catalog.roster_ids에 등록 → node music-archive/validate.mjs 실행 → 커밋. 미확인 항목은 null/미확인 유지.
- 정정과 추가는 기존 데이터 삭제 대신 Git 이력과 안정 ID로 추적한다. 별도 위키 문서의 수동 복제는 필수 아님. 기존 위키 서술이 틀리게 되면 함께 고친다.

## 열람과 이전

index.html은 정적 브라우저 검색 화면이며 외부 서버 없이 작동한다(HTTP로 제공). 검색 결과는 이름·파트·단체·공연·시즌·직책 및 출처를 함께 표시한다. 동일 이름·파트의 여러 단체 등장은 확인 후보로 표시한다. SQL이 필요하면 python3 music-archive/export_sqlite.py /tmp/music-archive.sqlite 로 읽기용 SQLite를 생성한다. JSON이 정본이고 SQLite는 재생성 가능한 산출물이다. 생성 DB는 Git에 커밋하지 않는다.

초기 이관: 후반 시즌 74건, Nordic Echo 93건, 카메라타전남 67건, 광양시립합창단 36건, 전남대 합창단 49건. 합계 319개 명부 등장 기록, 공연 2건, 시즌 스냅샷 1건, 단체 4개. 고유 인물 수는 확정하지 않는다.

참여 단체가 확인되어도 명부가 없으면 concert.ensemble_ids에만 등록한다. 빈 명부나 다른 공연 명부를 복사하지 않는다. ensemble_labels에는 공연 당시 제공 명칭을 보존할 수 있으며 documentation_note에는 자료 범위·누락 상태를 기록한다. source.wiki가 null이면 DB 원본을 출처 열람 링크로 사용한다.

온라인 공개 출연 명단도 등록한다. source.url, accessed_on, type을 남기며 공연 예고에서 확인한 출연자는 attendance=unverified로 유지한다. 기관 공식 자료 우선, 없으면 언론 및 공연 정보 사이트를 이용한다. 출연 악기나 직책이 명시되지 않은 경우 다른 명부를 근거로 확정하지 않는다. 미래 공연은 실제 개최 이후 별도 확인하며 예정 정보는 실제 출연과 혼동하지 않는다. 사용자 검수는 명부 전사의 정확성에 대한 확인이며 실제 출연 확인이 아니다.

프로그램북마다 직책 기호의 의미가 달라질 수 있다. source.legend에 원본 범례를, 개별 record.source_mark/source_role에 원본 기호·직책을 보존하고 role은 검색용 표준 직책으로 변환한다. 2026-03-20 책자에서는 +가 객원이며 후반 시즌의 객원차석과 구별한다.

## 발레·연극 확장 (v0.2)

기존 /music-archive/ 주소와 JSON ID를 유지한다. concert는 역사적 필드명이며 이제 모든 공연 회차를 뜻한다. genre는 music(생략 시 기본), ballet, theatre 등. 동일 제작 공연은 production_id로 연결하고 session_number와 time으로 회차를 구분한다. 발레·연극의 배역은 part에 원문대로 기록하며 직책과 구별한다. category는 dancer, actor, stage_crew를 추가한다. 한 사람이 한 회차에서 여러 배역을 맡을 경우 각각의 기록을 유지한다. 여러 회차 공통으로 병합된 배역표는 각 회차에 전사하되 casting_scope=all_sessions를 남긴다. 출연 기록 수는 고유 인물 수가 아니다. 실제 출연 여부와 소속은 별도 확인 전 확정하지 않는다.

## 제작 크레딧 확장 (v0.3)

catalog.production_credit_ids에 제작 프로젝트 ID를 등록하고 data/productions/<id>.json에 프로그램북의 제작진·기관 조직 명부·협력업체 크레딧을 보존한다. scope=production은 프로젝트 크레딧, organization_roster는 책자 시점의 기관 명부이며 실제 공연 참여를 뜻하지 않는다. entity_type은 person/vendor/ensemble로 분리하고 공연단체는 ensemble_id로 연결한다. 같은 인물의 복수 직책은 별개 크레딧으로 보존하며 동일인 확정은 별도 검증 후 person_id로 연결한다. 제작 크레딧은 회차별 출연 명부와 분리 집계한다. 공연에 명시된 협연단체는 해당 회차에 연결하되 개인 명부 미확보로 표시한다. 웹 제작 크레딧 검색 및 SQLite production_credit 테이블에서 조회한다.

발레단 단원 소개 페이지는 공연 캐스팅과 독립된 membership snapshot으로 등록한다. season에 책자 시점을 명시하고 source.type=booklet_membership_snapshot, source.production_id에 출처 제작 프로젝트를 연결한다. 단원 구분은 role에 수석단원/차석단원/상임단원/비상임단원 원문 그대로 기록하며 수석·차석의 계약 형태를 추정하지 않는다. 동일 책자 캐스팅과의 이름 일치는 명부 연결 후보이며 person_id는 확정하지 않는다. 약칭은 명시적으로 cast_name_aliases에 기록한다. 웹 검색에서 배역별 직급 후보를 표시하고 원명부를 독립적으로 조회한다.

공연별 객원 소개가 별도로 확인되면 기존 캐스팅 기록의 role과 role_source에 명시된 객원 구분과 출처를 추가한다. 객원은 단원 소속 스냅샷에 합산하지 않는다. 제작 자료 guest_cast에는 별도 소개 페이지의 분류를 보존하며, 동일 기관 명부 재등장은 supplementary_sources에서 기존 크레딧 ID를 참조한다. 어린이객원은 공개 프로그램에 기재된 배역과 객원 구분 이외의 사적 정보 및 사진을 저장하지 않는다.

회차 구분 없는 오케스트라 등 제작 공통 명부는 한 개의 roster로 저장하고 applies_to_concert_ids로 적용 회차를 연결한다. concert_id는 기존 호환용 첫 회차 앵커이며 실제 개별 출연을 뜻하지 않는다. 웹 회차 검색 및 SQLite roster_session에서 연결하고, 총 명부 등장 건수는 중복 합산하지 않는다. 단체 연혁은 출처와 시점이 붙은 ensemble.profile에 보존한다.

## 인물 연결 계층 (v0.4)

원본 명부 ID와 person_id는 수정하지 않는다. identity.mjs는 이름·악기 계열의 일치에 따라 재현 가능한 직접 후보 고리를 생성한다. 바이올린 I/II/악장, 팀파니/타악기, 트롬본/베이스트롬본은 계열을 통합한다. 원본 파트는 유지한다. 동일 단체 내 이름·분야 일치는 likely(유력), 다른 단체는 possible(추정). 악기 미확인 및 이름만 일치는 조사 대상으로만 표시한다. 무용·연기는 같은 단체 안에서만 자동 연결하며 어린이객원은 같은 제작 범위로 제한한다. 운영·지휘 직책은 단체와 직책이 일치할 때만 후보로 삼는다. 이것은 확률 추정이 아니라 규칙 기반 등급이다.

data/identity-links.json은 사람이 조사·판정한 개별 기록 ID 쌍의 지속적 근거 장부다. a,b,status,reason,evidence를 저장하며 possible/likely/confirmed/distinct를 지원한다. distinct는 자동 연결을 차단한다. confirmed에는 공개 전문 활동 자료 근거가 필요하며 추정 연결을 통해 전이적으로 확정하지 않는다. 원문을 변경하지 않고 장부를 고쳐 연결을 취소할 수 있다. 이름·분야만 맞는 외부 약력은 후보 근거이지 해당 공연의 실제 출연 증명은 아니다. 신규 명부는 자동 후보 계산에 포함된다. 웹의 단체 쌍별 후보 수는 이름·분야 조합을 중복 제거한 값이며 고유 인물 수, 실제 출연 횟수, 단체 소속 확정이 아니다. 제작진·업체 크레딧은 이 단계 자동 동일인 연결 대상에서 제외한다. 확인만/유력 이상/추정 이상을 선택하여 관계망과 인물 직접 연결 이력을 조회한다. 테스트: node music-archive/test-identity.mjs.

## 탐색용 인물 묶음과 연보 (2026-12-02)

[공연예술인 연보](people/)는 명부 기록·제작 크레딧을 사람 단위로 모아 연도순으로 보여 준다. 묶음은 `people.mjs`가 배포 때 `data/people.view.json`으로 새로 계산하는 파생물이며 정본 person_id·동일인 확정·실제 출연이 아니다. 정본 확정(person registry, confirmed)은 기존처럼 보수적으로 유지하고, 탐색은 일부러 느슨하게 한다.

- 묶는 근거: 동일인 장부와 자동 후보(확인·유력·추정)의 직접 연결, 제작 파일의 related_credit_candidates, 그리고 **같은 이름(공백 무시)·같은 분야**. 분야는 연극·뮤지컬/음악/무용/기타이며 단체가 달라도 묶는다. 배우와 같은 이름의 연출·작가 크레딧도 같은 분야면 묶는다.
- 묶지 않는 경우: 동일인 장부의 distinct, 어린이·청소년 객원(명시 연결만), 악기 계열이 다른 연주자, 원작자 크레딧, 다른 제작에 같은 날짜·시각으로 출연한 기록(동명이인 신호로 분리하고 표시). 인쇄된 구분 기호(서주희¹/서주희²)는 다른 이름으로 본다.
- 화면은 묶음 근거(확인/유력/추정/이름·분야 일치 건수)와 검토 표시(45년 이상 활동 기간, 이름 일치만으로 여러 단체 연결, 동시간 분리)를 함께 보여 준다. 약력 작품은 날짜가 없으므로 연보와 분리한다.
- 잘못 묶인 사람을 발견하면 해당 기록 쌍을 identity-links.json에 distinct로 기록한다. 다음 배포부터 분리된다. 반대로 놓친 연결은 possible/likely로 추가한다. 탐색 묶음을 정본 person_id로 옮길 때만 기존 확정 기준을 적용한다.
- 묶음 ID(`pg-<가장 앞선 기록 ID>`)는 구성원이 바뀌면 달라질 수 있으므로 외부 인용용 안정 ID로 쓰지 않는다. 테스트: node music-archive/test-people.mjs.

## 약력·동일인 규명 메모

프로그램북의 전문 약력은 출연 기록 또는 제작 크레딧에 profile_note로 추가한다. source.label/page, transcription_review, works(genre,title), awards, affiliations, notes를 보존한다. 배역은 part에 기록하고 role_source로 출처를 남긴다. 약력의 과거 작품은 별도의 공연 일시·단체 확인 전 공연/출연 기록으로 생성하지 않는다. 약력 일치 자체도 자동 동일인 확정 근거가 아니다. 판독이 불확실하거나 잘린 제목은 notes에 표시하고 완전한 작품명으로 보정하지 않는다. 상충하는 직책은 profile_note.printed_role 및 notes로 원문 병존. 웹 검색에서 펼침 메모를 제공하며 SQLite에는 JSON으로 보존한다.

## 경력 사건

catalog.json의 career_events는 날짜·단체·파트·사건 종류·근속 연수·출처·명부 연결 후보를 보존한다. 퇴임 등 사용자 전달 사건은 공개 자료 검증과 구별하고, 실제 출연·정확한 입단일·행정적 효력일을 추정하지 않는다. 기존 명부는 역사적 스냅샷이므로 수정하지 않는다. 웹 경력 사건 섹션 및 SQLite career_event에서 조회할 수 있다.

## 연극 연구실과 역추적 장부 (v0.5)

정본 JSON과 기존 URL·ID는 유지한다. theatre/는 동일한 catalog를 읽는 장르별 연구 화면이며 별도 DB가 아니다. 공연 제작 단위로 일정을 묶고, 약력 근거 장부의 이름 및 작품을 검색한다. 전체 명부 검색은 통합 화면에서 유지한다.

data/reverse-index/index.json(version 1)의 batch_ids와 data/reverse-index/<id>.json은 조사 회차별 근거 장부다. catalog.profile_reverse_index는 고정 manifest 포인터만 보존한다. source_roster_ids에는 사용한 원본 명부, excluded_roster_ids에는 의도적으로 제외한 명부, productions에는 production_id·일정 출처·명부 출처·roster_id·links를 둔다. unresolved_leads에는 기간·출처·후보 관계를 남기며 정확한 회차 수를 모를 때 임의 회차를 추가하지 않는다. 기존 조사 기록의 순서를 변경하지 않고 후속 조사 결과를 새 묶음에 추가한다. 화면/SQLite의 entry ID는 묶음 ID·종류·순번의 파생 키다.

- matching_cast: 원본 약력의 인명·작품명과 특정 제작의 별도 공개 명부에 적힌 이름이 일치. target_record_id로 연결하되 동일인 및 실제 출연 확정은 아니다.
- candidate: 약력 작품명과 공연 자료의 연결 후보. 정규 명부 및 출연 통계에 합산하지 않는다.
- chronology_excludes_profile_match: 후보 공연이 약력 작성 시점보다 나중이므로 그 약력의 출처가 될 수 없음.

reverse-index.mjs는 장부를 펼치는 공통 읽기 모듈 및 검증기다. 약력 원문·명부 ID·대상 제작·시점 상한·상태를 검증한다. 제작 기간만 아는 기록과 시각 미확인 일정은 정확한 공연 회차 수와 구별한다. recheck_leads 및 schedule_supplements는 조사 메모이며 자동 인물 연결의 근거로 사용하지 않는다. reverse-loader.mjs가 필요한 경우에만 회차별 파일을 순서대로 읽어 기존 인메모리 구조로 복원한다.

SQLite에는 profile_work(약력 작품 주장), reverse_entry(제작/기간 후보), reverse_link(상태별 근거), production_summary(확인된 일정 기록 집계)를 추가했다. profile_work는 출연 사실이 아니다. JSON이 정본이며 SQLite는 재생성한다. 명부의 선택 필드 season/concert_id는 누락과 null 모두 처리한다.

### 수집 재개 전 검증

```sh
node music-archive/validate.mjs
node music-archive/test-identity.mjs
node music-archive/test-reverse-index.mjs
python3 music-archive/export_sqlite.py /tmp/music-archive-new.sqlite
```

새 데이터는 원문·출처·일정·기록 ID의 검증 후 등록한다. 실제 개최·동일인·전사 검수는 별도 상태로 관리한다. 약력 시점 이전의 제작만 연결 후보로 간주한다. 장기 목표는 제작 객체의 독립, 외부 API 수집 및 중복 검사, 개인 연보와 제작 관계망이다. 별도 서버나 DB 분리는 현재 도입하지 않는다.

## 사용자 협업 — 원본 이미지 판독 보완

AI 접근 실패 자료는 [인간탐구 장부](human-research.md)의 H1(디지털 접근), H2(문헌·신문·잡지·서지), H3(사실상 입수 불가한 실물 프로그램북)로 분류한다. H1은 직접 링크·필요한 페이지/필드·실패 이유를 기록하고 필요할 때만 사용자에게 요청한다. H2는 소장처·열람 가능성을 확인하고 방문별로 묶는다. H3는 비활성으로 보존하며 반복 검색·자료 요청·수집 목표에서 제외한다. 확보 자료는 제작·일정을 대조하여 정본에 반영하고 완료 요청은 삭제한다. 이미 확인한 원본은 재요청하지 않으며 원본 이미지 자체는 저장하지 않는다. 장부는 일상 조사에서 전부 읽지 않는다.

## 공연장 레지스트리 (v0.6)

catalog.venues는 공간의 안정 ID와 parent_id, kind, aliases, name_history, address, latitude/longitude, opened_on/closed_on(정밀도 YYYY-MM-DD 또는 YYYY-MM 등 확인된 범위), seat_capacity, sources를 보존한다. concert.venue는 역사적 원문 표기(누락 시 확인된 출처로 보완), venue_ids는 실제 장소 객체 배열이다. 여러 공간을 명시한 공연은 복수 연결하되 상위 공간 집계는 공연 ID 기준 중복 제거한다. 세부 홀이 불명확하면 시설 수준으로만 연결하고 추정하지 않는다. 빈 venue_ids는 미기재 또는 미연결로 허용하며 검증 가능한 공개 공연 출처를 우선 검색하고 venue_source에 기록한다. 신규 장소는 기존 별칭/주소/연혁과 대조한 뒤 안정 ID를 등록한다. 폐관·명칭 변경 시 기존 ID와 공연 표기를 유지한다. 좌표·객석·개폐관 시기 등은 근거가 없으면 null; 현재 수용 규모를 과거에 소급하지 않는다. 공연장 연구실(venues/) 및 SQLite venue, venue_alias, venue_name_history, concert_venue에서 조회한다. validate.mjs와 test-venues.mjs로 참조·별칭·상위 시설 순환 및 다중 공간 집계를 검증한다.

### 공간 동일성 원칙

공간 동일성은 물리적 공연 공간의 연속성을 기준으로 한다. 명칭·운영 주체 변경, 개보수·증축·재개관 및 객석 규모 변경만으로 새로운 ID를 만들지 않는다. 연혁과 시점별 시설 정보로 기록한다. 같은 물리 공간의 중복 ID는 기존 대표 ID로 연결을 이관하고 merged_ids에 이전 ID를 보존한다. 회관명과 공연장명이 단일 공연 공간을 가리키는 것이 확인되면 통합한다. 같은 시설 안에서도 실제로 다른 무대(대극장/소극장 등)는 별도 ID로 유지한다. 불명확한 경우 근거 확보 전 병합하지 않는다.

## 광주소극장축제 수집

1998년 시작한 광주소극장축제는 시립극단과 별도의 민간 공연예술 조사 축이다. 기존 `series_number`에 `제N회 광주소극장축제`를 기록하고 개별 작품·단체·공연장·명부를 같은 정본에 연결한다. 협력극장 공연·초청작·기간 앵커는 documentation_note에 명시한다. 정확한 회차를 모르면 시작일 앵커만 등록하며, 명부가 없으면 빈 roster를 만들지 않는다. 장르를 연극으로 일괄 분류하지 않고 음악·기타 공연예술을 구분한다. 공식 편성표 내부 상충과 개별 개최 확인 여부를 구별한다. 연도별 자료원 및 미해결 단서는 작업 메모에 유지한다.

## SQLite 초기 이전 스냅샷 (v0.7 준비)

정본은 이 단계에서 JSON 그대로 유지한다. 기존 변환기를 확장하여 SQL 주요 컬럼, 개별 레코드 JSON, 역추적 회차 및 명시적 동일인 연결, 모든 data/**/*.json 원본 바이트를 source_document에 보존한다. archive_metadata에 원본 커밋과 정본 상태를 기록한다. 외래키, SQLite integrity_check, 테이블별 수량, 원본 바이트 왕복 일치 검사 후 CI에서 실제 SQLite 파일을 90일 보관하는 Actions artifact로 제공한다. 생성물은 아직 서버의 쓰기 정본이 아니며 Git에 바이너리를 커밋하지 않는다. 서버 전환 시 별도의 변경 이력·증분 쓰기·백업·스냅샷 발행 프로토콜을 설계하고 이중 쓰기를 금지한다.

```sh
python3 music-archive/export_sqlite.py /tmp/music-archive.sqlite
```

## 역추적 장부 독립 저장 (v0.7)

- v0.7 당시 정본 공연/작품/단체/장소는 catalog.json에 유지했으나 v0.8에서는 공연을 독립 저장한다. 역추적 장부는 data/reverse-index/index.json과 회차별 data/reverse-index/<batch-id>.json에만 기록한다. catalog의 profile_reverse_index 포인터는 고정이며 batches를 다시 삽입하지 않는다.
- 새 회차는 기존 index의 batch_ids 끝에 ID를 추가하고 해당 회차 JSON을 같은 Git 커밋으로 작성한다. 이미 있는 회차 수정은 해당 파일만 변경한다. ID와 배열 순서는 기존 파생 entry ID를 보존하기 위해 변경하지 않는다. 목록 누락·중복·미등록 파일은 CI 오류이다.
- 일반 공연/장소 화면은 역추적 장부를 불러오지 않는다. 연극 연구실과 검증기, SQLite 내보내기만 복원한다. SQLite의 source_document는 분할된 원본 파일을 모두 보존한다.
- 2026-11-30 이전 30개 회차의 원본 객체를 내용 및 순서 그대로 분리. 새 조사에는 이 경로를 사용한다. 개정 이력: 당시 1MiB에 재접근하면 SQL 서버 이전을 먼저 확인하기로 했으나, v0.8의 자료·인용·회차 독립 재구성으로 이 방침을 대체했다.

## 자료·인용·회차 정본 독립 (v0.8)

원칙: 근거는 복사하지 않고 참조한다. 세 층의 의미는 다음과 같다.

- **자료(source)**: data/sources/<source-id>.json. 문서의 URL, 유형, 열람일 등 문서 식별 메타데이터. data/sources/index.json의 source_ids 순서에 append. 동일 URL을 기존 레지스트리에서 먼저 확인하고 재사용하며, 다른 URL은 동일 문서라는 별도 근거 없이는 병합하지 않는다. 이관 시 미확인 유형/열람일은 null; URL 변경 및 정정은 기존 ID의 재사용이나 무근거 병합으로 처리하지 않는다. 동일 URL의 내용이 바뀌면 새 인용에서 열람시점·주장·변경 내용을 구별한다.
- **인용(citation)**: data/concerts/<production-id>.json의 citations 배열에 있는 파일 내 안정 ID(cite-001 등). evidence는 기존 필드(source_url, venue_source, completion_source, time_source, ensemble_source, documentation_note)를 키로 둔다. URL은 {kind:"url",source_id:"src-000001"}, URL과 당시 열람/라벨/주석 등 복합 근거는 {kind:"object",source_id:"src-000001",fields:{...}}(fields에 url 없음), URL 아닌 기존 값과 주석은 {kind:"literal",value:...}. 기존 주석 안의 URL은 원문 동치 보존을 위해 문자열 그대로 유지한다. 이관 시 추측해서 신규 열람일·자료 유형을 넣지 않는다. 새 자료 열람 시점은 해당 인용의 fields.accessed_on 또는 note에 명시한다. 같은 근거와 관찰을 실제 공유하는 회차만 같은 인용 ID를 사용한다. 다른 종류의 근거는 별도 evidence 키를 사용한다. 기존 표현에 없는 복수 자료의 일반적인 주장 모델은 추후 별도 설계 대상으로 남긴다.
- **회차(concert)**: 제작 파일의 concerts 배열. 기존 ID와 날짜·시각·장소·판정·production_id·session_number를 유지하며 citation_id를 명시한 경우에만 그 인용을 참조한다. citation_id 없는 회차에 제작 전체 근거를 자동 상속하지 않는다. production_id가 없는 기존 회차는 data/concerts/standalone/<concert-id>.json의 단일 회차로 저장하고 제작 ID를 만들지 않는다. 정식 제작 크레딧 data/productions/과 혼동하지 않는다.

### 신규 등록 절차

1. 공개 자료를 확인하고 [자료 URL 검색 색인](https://belorin.github.io/music-archive/data/source-lookup.json)에서 기존 source ID 후보를 찾는다. 최신 main의 sources/index.json과 해당 파일을 대조한다. 신규 자료만 새 ID를 할당하고 index의 끝에 추가한다.
2. [검색 색인](https://belorin.github.io/music-archive/data/search-index.json)으로 제작·작품·연도·단체·인명 후보와 파일 경로를 찾는다. 이름 일치는 동일인 확정이 아니다. 검색 색인은 배포 시점의 파생본이므로 최신 main의 manifest와 해당 파일을 대조한다. 로컬에서는 node music-archive/build-catalog-view.mjs /tmp/archive-view로 생성한다.
3. 제작 파일의 기존 회차/인용을 확인하고 새 인용 또는 기존 인용을 명시적으로 가리키는 회차를 추가한다. 기존 사실이 정정되면 기존 concert ID를 보존한다. 자료 파일·제작 파일·manifest 변경은 원자적인 한 커밋으로 저장한다. 새 제작/독립 회차 ID는 data/concerts/index.json의 production_ids/standalone_ids 끝에, 신규 회차 ID는 concert_ids 끝에 추가한다. 이 순서가 기존 전체 회차 배열을 보존한다. 새 기록이 없으면 catalog.json을 수정할 필요가 없다.
4. 명부·크레딧·역추적 장부는 기존 독립 경로에 작성한다. 신규 명부/크레딧/작품/단체/공연장 등 등록부가 변할 때만 catalog.json을 수정한다. 기존 출연 판정, 동일인 검증, casting_scope와 역추적 구분 원칙을 유지한다.
5. validate.mjs 및 기존 테스트, test-catalog-loader.mjs, export_sqlite.py를 실행하고 CI를 확인한다. manifest 누락·중복·미등록 파일 및 인용 참조 오류, 회차의 인라인 근거, catalog.concerts 배열의 재삽입은 오류다. ID 목록은 끝에만 추가하며 ID 재사용 금지. 병합 시 동시 수정을 확인하고 충돌 시 새 main을 다시 읽어 재검증한다.

### 읽기 경로와 이관 기록

catalog-loader.mjs와 catalog-fs.mjs는 기존 in-memory catalog를 복원한다. Python catalog_loader.py는 같은 계약을 구현하며 SQLite exporter는 기존 관계형 투영을 유지한다. 브라우저는 배포 단계에서만 생성된 data/catalog.view.json을 우선 사용하여 수백 개 원본 파일 요청을 피한다. 원본 파일이 있는 개발 환경에서는 로더로 복원한다. 합본 및 검색 색인은 Git에 편집 가능한 정본으로 커밋하지 않는다. SQLite는 여전히 검증된 초기 이전/분석 스냅샷이며 서버 쓰기 정본은 아니다.

- 기준: 380357344f722ce7256ca902116f74d029e6b57d, 데이터 이동 전용 커밋 [2aa2fff](https://github.com/belorin/belorin.github.io/commit/2aa2fff7cfc7ea06a9393207f548489a3fcbf4f1). 그 이전 회차별 수정 이력은 catalog.json의 Git 기록에서 찾는다.
- 688회차, 제작 385개 및 독립 회차 31개, 자료 179개, 인용 418개. 828,907→147,433 bytes. 기존 회차 순서·누락/null·출처 및 판정 보존. 명부/제작진/작품/단체/장소/역추적 원본은 그대로.
- SQLite 비교에서 기존 논리 테이블의 수량을 동일하게 유지하되 물리 파일을 담는 source_document는 파일 분리로 증가한다. 원본 파일과 관계형 데이터를 함께 보존하며 이후 서버 전환 때 자료·인용의 독립 SQL 모델을 설계한다.

## 역추적 조사 현황 통합 (v0.8 보완)

원본 조사 회차·entry ID·링크를 삭제하거나 합치지 않는다. data/reverse-review.json에는 사람이/AI가 원자료를 대조해 확인한 동일 조사 대상의 entry ID 묶음과 남은 과제만 기록한다. registered는 일정/편성이 정본에 반영됐다는 뜻이며 모든 명부·실제 출연이 확인된 것은 아니다. open은 동일 조사 대상으로 묶었으나 미해결, unreviewed는 아직 별도 검토되지 않은 기존 후보다. human은 인간탐구로 이관한 과제(`human_category`: H1/H2/H3 필수), discarded는 범위 밖·근거 부족·정본에 이미 보존된 비생산적 질문 등 검토 후 폐기한 조사 과제다. 두 상태는 등록 완료가 아니며, 원본 근거와 판정 사유는 보존하되 일반 조회에서 항상 제외한다. 독립적인 새 자료가 실제로 확보되면 명시적으로 open으로 되돌릴 수 있다. 다른 연도·제작·지역/전국 대회를 제목만으로 합치지 않는다.

[역추적 통합 색인](https://belorin.github.io/music-archive/data/reverse-review.view.json)은 배포 시 자동 생성된다. 기존 제작 ID로 조사 결과를 통합하고 동일 내용·링크는 한 번만 집계하되 원본 entry ID와 링크 ordinal을 모두 참조한다. 같은 제작의 다른 근거·판정은 그대로 남긴다. 새 조사 전 통합 색인에서 제작 ID·작품·인명과 lead 상태를 확인하고 해당 원본만 읽는다. 이미 등록된 후보는 남은 과제만 조사한다. 새 조사로 기존 후보가 해결되면 review에 근거 entry ID와 실제 정본 production_id를 연결한다. CI는 모든 원본 entry 및 링크의 참조 수와 대상 제작의 존재를 검사한다. 검색 색인은 파생물이며 배포 시점과 최신 main 차이를 고려한다.


## 자료 이용권과 철회

이용조건이 명확하지 않거나 무단 복제·전송·배포 금지가 명시된 기록원 자료는 공개 정본·위키·역추적 장부의 수집·인용 대상에서 제외한다. 원자료 링크도 공개 연구 기록에 남기지 않고, 독립적으로 확인된 허용 자료만 등록한다. 권리상 철회가 필요한 자료는 sources/index.json의 withdrawn_source_ids에 기존 ID를 보존하고 source_ids와 자료 파일에서 제외한다. 철회 ID는 다시 사용하지 않는다. 신규 자료 번호는 활성 및 철회 ID 전체의 최대 번호 다음으로 할당한다. 관련 인용·명부 및 파생 분석도 함께 정정한다. Git 이력·이전 배포 및 산출물의 별도 정리는 권한과 범위를 확인하여 처리한다.


신문 보도는 기사 원문·이미지의 복제나 명부의 기계적 전재가 아니라 공연·인물·일자·역할 등 객관적 사실을 선별하여 구조화하고 출처를 남기는 방식으로 조사에 활용한다. 명시적 이용 제한 기록원 제외 원칙은 유지한다.


### 지역 연극인 탐색용 느슨한 연결 (2026-12-01)

광주 지역 공연 제작의 동일 이름·연기 분야는 타 극단이라도 명시적 possible 직접 연결로 적극 등록한다. 지역 활동 시기, 약력 작품·배역 또는 반복 협업 인맥이 교차하면 likely로 상향할 수 있다. 기존 distinct/confirmed 등 명시 판정을 덮어쓰지 않는다. 외지 동명, 미성년자, 직능 상충, 연대 불일치는 제외하거나 별도 검토한다. 추정 이상 관계망과 연보 탐색에 활용하되 원본 person_id 및 실제 출연 판정은 변경하지 않으며 전이적으로 확정하지 않는다. 약력 기반 작품 후보는 reverse-index에 두어 확정 출연 통계와 분리한다. 이번에는 알고리즘 변경 없이 직접 검토 장부를 확대한다.


### 분석 연구의 재사용 및 실용적 증거 기준 (2026-12-02)

등록 규칙과 분석상의 가정을 분리한다. 원본의 불확실성을 보존하면서도 연구를 불필요하게 막지 않는다.

- 대규모 관계망 분석은 최신 main의 Performing arts archive validation artifact SQLite를 우선 사용한다. archive_metadata.source_commit, 실제 테이블 스키마, 입력 해시를 먼저 확인하고 정본 JSON을 하나씩 읽지 않는다. 쓰기 정본과 분석 스냅샷을 구별한다.
- 분석에는 이름·지역·시기·직능의 맥락을 이용한 잠정 연결을 사용한다. likely·possible·미판정의 차이와 명시 distinct를 보존하고 동명 충돌·상충이 있는 경우 분리한다. 중요한 결론을 바꾸는 연결만 검증 우선순위로 삼는다. confirmed나 person_id를 모든 인물에게 확보하려는 전수 조사는 하지 않는다. 분석 가정으로 정본의 동일인 판정을 덮어쓰지 않는다.
- 취소·연기·상충의 명시 근거가 없는 공연 안내, 포스터, 프로그램북은 예정 기준으로 기본 연구에 포함한다. historical_schedule_unverified와 attendance=unverified는 부정 판정이 아니다. 모든 역사 공연의 사후 개최 확인이나 실제 출석을 확인하려고 반복 검색하지 않는다. 명시 취소는 기본망에서 제외하고 연기는 변경 일정과 대조하며 민감도 검정은 연구 질문에 필요할 때만 한다.
- 공동 제작을 회차·레퍼토리·실제 소속·기관 직책과 구별한다. 평가(연극제 심사), 수상, 지원 관계도 별도 층으로 취급한다. 심사위원을 공동 제작자로 계산하지 않는다.
- 해당 연구를 시작할 때만 [연결망 분석 장부](../wiki/gwangju-theatre-social-network-analysis.md)와 [극단 생태계](../wiki/gwangju-small-theatre-ecology.md)의 관련 분석 ID 및 발견 키를 조회한다. NET-06-A(2022년까지 5각형)·NET-06-B(2026년까지 3각형)는 NET-07에서 재확인된 기존 발견이다. 새 제작·직능·기관·소속 변화나 반증이 추가될 때만 발전시킨다. 동일 발견을 다시 새 성과로 보고하거나 이미 확인된 원본을 다시 검색하지 않는다.
- 계산 결과는 입력 SHA, 필터/단위/가중치, 실행 코드·시드·원시 결과, 발견 키와 상태를 보존한다. 같은 입력·질문·매개변수는 기존 결과를 활용하고 새로운 커밋에서는 변경된 입력·결과를 비교한다. 전체 재실행은 질문 변화, 새 데이터, 재현 검증, 오류 수정 등 명시 목적이 있는 경우에 한다. 기존에 접근 불가로 분류된 자료는 새로운 접근 경로나 필요성이 생겼을 때만 재개한다.
- 일반 조사에서는 현재 작업 범위에 필요한 액션·정본 ID만 읽는다. 연구 결과는 위키 분석 장부, 사실·근거는 DB, 실제 인간 접근이 필요한 자료는 기존 인간탐구 장부를 이용한다. 분석 지침 때문에 신규 탐사를 제한하거나 매 회차 장부 전체를 읽는 것은 금지한다.

## 에이전트 액션 계층 v1 — 데이터 조작의 압축

정본 구조(v0.8)는 그대로 유지하고 AI는 전체 JSON 대신 작은 선언형 액션 배열을 작성한다. CLI가 정확한 ID 검색, 자료 URL 중복 검사, 철회된 ID 재사용 방지, 인용 공유/분리, manifest 등록, 검증을 담당한다. 검색은 후보이지 동일인 판정이 아니다. 원자료·판정·실제 참석 여부는 연구자가 책임진다.

### 로컬 (Claude Code 등)

```sh
node music-archive/archive-actions.mjs find person 윤희철 20
node music-archive/archive-actions.mjs find concert 햄릿 10
node music-archive/archive-actions.mjs find source 'https://example.org/' 10
node music-archive/archive-actions.mjs batch /tmp/archive-request.json
node music-archive/archive-actions.mjs batch /tmp/archive-request.json --apply
node --test music-archive/test-archive-actions.mjs
```

find의 종류: person(인물 등록부+출연+제작 크레딧), record, credit, concert, source, work, ensemble, venue. 기본 20건, 최대 100건; total로 누락 여부를 확인한다. 공연 검색은 ID/제목/날짜/단체 ID/작품 ID를 대상으로 한다. 전역 검색 이후 필요한 기존 정본 파일만 읽는다. batch는 기본 dry-run이며 임시 복사본의 전체 정본 검증을 통과한 경우에만 --apply로 실제 파일을 변경한다. 결과에는 조작 수, 변경 파일 경로, ID만 반환한다. 데이터 변경은 한 Git 커밋으로 묶고 push 충돌 시 최신 main에서 재검증한다. 로컬 lock은 다른 액션 프로세스만 막는다. 수동 편집과 동시에 실행하지 않는다. 여러 파일의 파일시스템 쓰기는 Git 커밋 수준의 원자성과 다르므로 커밋 전 검토한다.

### 액션 입력 계약

JSON 배열(최대 500개); 실행 순서대로 참조가 성립해야 한다. 아래는 형식 예시이며 실제 조사 근거로 등록하지 않는다.

```json
[
  {"op":"addSource","url":"https://example.org/program","type":"news","accessed_on":"2026-12-01"},
  {"op":"addRecord","roster_id":"EXISTING_ROSTER_ID","value":{"id":"NEW_RECORD_ID","name":"배우 이름","part":"배역","category":"actor"}},
  {"op":"updateRecord","roster_id":"EXISTING_ROSTER_ID","id":"NEW_RECORD_ID","expect":{"part":"배역"},"changes":{"part":"정정 배역"}}
]
```

- addSource: URL로 정확히 일치하는 기존 ID 반환, 없으면 신규 ID 배정.
- addWork/addEnsemble/addPerson/addVenue: value에 기존 스키마에 맞는 안정 ID 및 필드. 이름만으로 기존 인물 합치기 금지.
- addConcert: value에 id/date/title/ensemble_ids/work_ids, 제작이면 production_id/session_number; 기존 근거 필드(source_url 등)를 평평하게 제공하면 자동 분리. 같은 자료와 근거 조합은 제작 파일에서 같은 citation_id 재사용. 여러 회차의 근거가 다르면 인용 분리. 기존 회차 ID의 변경은 updateConcert 사용.
- updateConcert: id, changes, expect(변경 필드별 예상 기존 값). 근거 변경은 evidence 객체와 expectCitation(기존 citation_id 또는 null); 기존 공유 인용을 제자리 수정하지 않는다.
- addRoster: value에 기존 명부 스키마(출처, 단체, 회차/시즌, records 등). addRecord: roster_id와 value(안정 ID, 이름, part, category); person_id=null, attendance=unverified, role=null 기본값. updateRecord: roster_id/id/changes/expect.
- addProductionCredits: value에 기존 제작 크레딧 파일 구조. addCredit: production_id와 기존 크레딧 스키마 value. addIdentityLink: value에 a/b/status/reason/evidence; 이전 판정을 덮어쓰지 않는다. addReverseBatch: value에 기존 역추적 배치 구조.
- 동일 ID와 동일 내용의 신규 등록은 no-op. 동일 ID의 다른 내용은 오류. 수정은 기존 값 명시가 필수(누락과 null은 기대값 비교에서 동일 취급). 선택적 as로 액션 결과 ID를 이름에 저장하고 뒤의 액션 값에서 "$이름"으로 참조할 수 있다. 자동 인물 병합, 기록 삭제, 권리 철회, 기존 역추적 회차의 변경은 이 초판에 없다.
- 근거의 사실 정확성, 다른 ID에 숨은 중복 제작·동명이인, 자료 이용 권한은 자동 검증이 해결하지 않는다. 명시적 확인과 원본 연구 규칙을 계속 적용한다.

### GitHub 연결만 가능한 에이전트 (ChatGPT 등)

CLI를 직접 실행할 수 없어도 GitHub Actions로 동일한 액션을 처리할 수 있다. 이 기능은 코드 PR이 main에 병합된 뒤 사용한다.

1. 최신 main으로부터 고유 브랜치 archive-request/<조사ID>를 생성한다.
2. 위 JSON 배열만 music-archive/action-request.json에 신규 커밋한다. 프로그램 코드를 함께 수정하지 않는다.
3. Archive action layer 워크플로가 해당 브랜치에서 테스트/전체 정본 검증/액션 실행/SQLite export를 수행한다. 성공하면 봇이 정본 변경과 요청 파일 제거를 한 커밋으로 해당 브랜치에 저장한다. 결과 artifact 및 GitHub Actions 로그를 확인한다. 실패 시 브랜치에는 미처리 요청만 남는다.
4. 결과 커밋과 diff를 확인하고 main에 대한 PR을 만든다. main 자동 병합은 하지 않는다. 같은 브랜치에서 미처리 요청을 중복 제출하지 않는다. 오래된 요청 브랜치는 최신 main에서 재실행하고 판정 충돌을 해결한다.

읽기는 기존 배포 검색 색인으로 후보를 좁히되 배포 지연을 고려해 최신 main의 원본을 확인한다. 로컬 또는 GitHub Actions 내부에서만 큰 정본 전체가 검증용으로 로딩된다. 성공 결과/오류 메시지만 모델에 전달하는 것이 목적이다. 토큰 절감량은 추후 실제 같은 조사량의 비교로 측정한다.


## 에이전트 액션 계층 v2 — 연구 후보와 복합 등록

2026-12-01 실제 조사에서 연결 액션이 71개 중 47개를 차지한 점을 개선한다. 기존 v1 액션과 정본 스키마는 유지한다. 새로운 기능은 조사 판단을 대체하지 않고, 기계적으로 반복할 후보 검색과 입력을 압축한다.

### 인물 연결 후보 → 검토 → 일괄 승인

로컬 CLI:
```sh
echo '{"roster_ids":["실제-명부-ID"],"limit":30}' | node music-archive/archive-actions.mjs suggestIdentityLinks -
```

GitHub 요청 배열에도 같은 읽기 액션을 넣을 수 있다:
```json
[{"op":"suggestIdentityLinks","roster_ids":["실제-명부-ID"],"limit":30}]
```

- roster_ids 또는 record_ids 필수. 광주 지역 공연 또는 단체 소재 근거가 양쪽에 있어야 하며, 지역 활동이 확인된 단체는 local_ensemble_ids로 명시 가능(연구자가 지역 근거를 확인할 책임). 공연 장소는 배우의 거주지나 소속을 증명하지 않는다.
- 현재 범위는 배우(category=actor)만. 이름의 NFC 및 공백 정규화, 동일 직능, 별도 제작, 지역 근거, 동일 극단, 공통 출연 표기 이름, 날짜 간격을 비교한다. 명시적 어린이/청소년 객원 기록, 기존 명시 판정(별개 포함), 양쪽 person_id가 있는 기록, 동일 제작 및 설정 간격 초과(기본 40년)는 제외한다. 알려지지 않은 지역은 추측하지 않는다. 공통 이름은 확인된 동일인이 아니다.
- 서로 다른 자료 URL 또는 같은 URL 여부, 연도 간격, 동일 극단이나 공통 이름 2개 이상에 따라 유력/추정을 제안한다. 날짜 미확인 또는 같은 자료 URL이면 추정으로 제한한다. 이것은 통계적 확률이 아니라 휴리스틱이며 확정 판단을 만들지 않는다.
- 기본 출력은 rosters, records, items의 사전/배열 구조이며 fields에 각 배열의 열 정의가 있다. 인덱스는 0부터. detail:true는 풀어 쓴 결과, limit 최대 100, offset으로 페이지 조회. common_names_sample 최대 8명; 전체 이름 목록이 필요하면 detail:true.
- 승인할 후보만 candidate_ids로 선택하거나, 현재 페이지를 전부 검토해 동의한 경우 같은 검색 조건/offset/limit 및 review_token으로 일괄 승인한다. 후보 내용이나 목록이 달라지면 오래된 토큰은 실패한다. 기존 판정을 덮어쓰지 않고 새 possible/likely 직접 연결만 저장하며 person_id와 attendance는 수정하지 않는다. 승인 전 후보의 근거를 검토해야 한다.

```json
[{"op":"acceptIdentityLinks","roster_ids":["실제-명부-ID"],"limit":30,"review_token":"실제로 검토한 결과의 토큰"}]
```

부분 승인: review_token 대신 candidate_ids 배열. 다른 등급이나 사유를 부여하려면 기존 addIdentityLink로 개별 판단을 명시한다. 후보 결과와 승인 결과는 로컬 출력 또는 archive-action-result artifact에서 확인한다. GitHub만 쓰는 환경에서는 읽기 전용 요청 브랜치에 요청 파일 제거 커밋이 생기지만 정본 수정 및 main 병합은 불필요하다. 새 승인 브랜치는 최신 main을 기준으로 생성한다.

### 복합 등록 registerPerformance

하나의 제작에 반복되는 제목·출처·공연 정보를 공유하고 회차별 차이만 명시한다. 기존 안정 ID를 명시하거나 신규 제작 ID에서 회차/명부 기록 ID를 생성한다. 다음은 형식 예시(가상의 공연)이다.

```json
[{
  "op":"registerPerformance",
  "value":{
    "id":"example-production",
    "title":"예시 공연",
    "source":{"url":"https://example.org/show","type":"news"},
    "shared":{"genre":"theatre","ensemble_ids":["기존단체ID"],"work_ids":["기존작품ID"],"documentation_note":"예고 일정"},
    "sessions":[{"date":"2026-01-01","time":"14:00"},{"date":"2026-01-01","time":"19:00"}],
    "rosters":[{
      "id":"example-cast",
      "ensemble_id":"기존단체ID",
      "concert_id":"example-production-1",
      "source":{"label":"명부 출처","wiki":null,"url":"https://example.org/show"},
      "entries":[["배우 A","배역 A"],["배우 B","미표기"]]
    }]
  }
}]
```

새 작품/단체/장소는 value.works/ensembles/venues에 원 스키마 객체를 제공한다. 공유 필드에 날짜·회차 ID 금지; sessions에 실제 확인된 일정 또는 기간 앵커만 입력. 공연별 자료와 정보가 다른 경우 해당 회차에서 덮어쓴다. entries는 [이름, 배역/파트, category(생략 시 actor)]이고 원래 records 객체도 사용 가능. 명부 적용 회차는 concert_id 및 명시적 applies_to_concert_ids만 사용하며 전체 회차로 자동 확장하지 않는다. 제작 크레딧은 value.credits에 source와 기존 credits 배열을 제공하며 title을 자동 보충한다. 출처 공유는 회차 자료/인용 계층에 적용되며 명부 출처는 별도 명시한다. 같은 ID의 다른 내용은 충돌로 중단. 묶음은 기존 검증 절차에 따라 적용한다. 기존 addProductionCredits에도 title 누락 검사를 추가했다.

### findResearchTasks — 다음 조사 대상 조회

```sh
echo '{"kinds":["missing_cast","reverse_lead","profile_work"],"ensemble_id":"theatre-y","limit":10}' | node music-archive/archive-actions.mjs findResearchTasks -
```

GitHub 요청에서도 {"op":"findResearchTasks",...} 사용 가능. from_year/to_year 및 ensemble_id는 선택 사항(기간이 불명확하면 연도 필터 결과에서 제외). missing_cast는 연극/뮤지컬의 회차·단체에 연결된 배우 명부가 없는 항목을 제작·단체별로 묶는다(v3). reverse_lead는 통합 장부의 open 및 unreviewed만 보여 준다. registered/human/discarded는 include_deferred:true에서도 제외된다. 이는 조회 결과의 토큰 절감이며 원본 역추적 파일의 기계적 로딩을 제거하는 변경은 아니다. profile_work는 기존 약력 작품 중 역추적 장부에 후보/매칭이 없는 작품만 표시한다. 이미 등록된 lead의 잔여 조사 사항까지 자동 추적하는 기능은 아직 없다. 이들은 조사 우선순위 후보이지 기록 부재나 공연 미개최의 확정이 아니다. 출력 제한/offset은 연결 후보와 같다.

### 검증 및 평가

기존 테스트에 복합 등록 재실행, 명부 범위 유지, 출처/지역/공통 이름 기반 연결 제안, 명시적 승인, 기존 distinct 보호, 오래된 후보 토큰 거부, 압축 응답, 등록된 역추적 후보 제외를 추가한다. 전체 정본 및 SQLite 검증은 기존 CI를 따른다. 액션 수와 모델 입력/출력 토큰은 다르므로 절감률은 실험 후 기록한다. 대규모 후보 탐색을 기본 자동 확정/자동 승인으로 바꾸지 않는다.


## 에이전트 액션 계층 v3 — 조사 문맥·시도 장부·안전한 보강

v2의 정본 및 판정 원칙을 유지한다. 신규 사건 스키마나 인물 자동 병합은 추가하지 않는다.

- `getResearchContext`: ensemble_id 필수, limit 1–30(기본 12). 해당 단체의 제작/일정/공연 명부/시즌 명부 수, 최근 제작 ID·경로·기간·명부 ID, 반복 출연 표기 이름, 시즌 명부의 직책 표기와 출처, 미해결 조사 과제를 제한된 크기로 반환한다. 동일 이름은 동일인 또는 소속을 의미하지 않는다. 개별 제작/명부는 필요할 때만 정본을 열람한다.
- `suggestProductionMatches`: title 필수(정규화 후 2자 이상), ensemble_id/date 선택, limit/offset. 제목과 연결 작품명, 극단, 날짜 간격을 비교한다. 후보일 뿐 동일 제작을 자동 병합하지 않는다. 기간 앵커와 실제 회차는 계속 구별한다.
- `findResearchTasks`: 각 항목에 task_key를 반환한다. 제작·단체·미확보 회차 또는 미확인 약력 작품의 범위가 달라지면 다른 키가 나온다. 전체 조회와 단체별 조회에서 동일한 미확보 범위는 같은 키를 유지하며 공동제작 상대 단체의 과제를 함께 숨기지 않는다. 기존 limit/offset 유지. as_of는 YYYY-MM-DD(기본 UTC 오늘), 보류 과제도 기본 조회하며, include_deferred:false일 때만 제외한다. total은 필터 적용 후 수, all_total은 전체, deferred는 재시도 유예 권고 수.
- `recordResearchOutcome`: value의 id는 안정적인 조사 시도 ID(같은 내용 재실행은 no-op), task_key는 실제 조회 결과, checked_on은 실제 조사일, status는 not_found/blocked/needs_user/found/retry, note는 결과 및 이유. queries(최대 20개) 및 기존 등록 source_ids(최대 20개)는 선택. not_found는 기본 30일, blocked는 7일 뒤 재조회 권고; retry_on으로 변경 가능. needs_user는 retry_on 없으면 기한 미정 권고, retry로 해제. 새 단서가 있으면 언제든 조사할 수 있다. found는 사실 등록을 대체하지 않고 여전히 부족한 과제는 숨기지 않는다. 조사 실패는 자료의 부재를 확정하지 않는다. 공개 이용 제한 자료 링크나 비공개 정보는 장부에도 남기지 않는다.
- `appendNote`: target roster/concert/record, id, text, source:{url,type?,accessed_on?}. record는 roster_id 및 기존 profile_note 필수. source URL을 등록하고 메모에 [src-…] 참조를 추가, 기존 문장은 보존한다. 같은 내용 재실행은 중복 추가하지 않는다. concert는 지정 회차의 인용만 분리/재사용하며 다른 공유 회차를 수정하지 않는다. 아직 범용 사건 객체가 아닌 메모 축적용.
- 모든 액션 batch(dry-run 포함)는 임시 복사본에서 Node 정본 검증과 Python SQLite 내보내기를 통과한 후에만 적용한다. 로컬 Python 3 필요, 기본 실행 파일 python3, Windows 등에서는 ARCHIVE_PYTHON 환경변수로 python 지정 가능. 간략 entries와 addRecord의 printed_mark 기본값은 null.

예시(실제 ID/조회 결과로 교체):

```json
[
  {"op":"getResearchContext","ensemble_id":"theatre-tobagi","limit":8},
  {"op":"suggestProductionMatches","title":"금희의 오월","ensemble_id":"theatre-tobagi","date":"2022-05-20","limit":8},
  {"op":"findResearchTasks","ensemble_id":"theatre-tobagi","include_deferred":true,"limit":10}
]
```

```json
[
  {"op":"recordResearchOutcome","value":{"id":"attempt-UNIQUE-ID","task_key":"ACTUAL-TASK-KEY","status":"not_found","checked_on":"2026-12-01","note":"확인한 자료와 미확보 이유","queries":["검색어"]}},
  {"op":"appendNote","target":"roster","id":"ACTUAL-ROSTER-ID","text":"출처에서 확인한 새로운 사실과 불확실성","source":{"url":"https://example.org/article","type":"news","accessed_on":"2026-12-01"}}
]
```

읽기 전용 액션은 로컬 CLI에서도 JSON 옵션 파일 또는 stdin(-)으로 실행 가능. GitHub에서는 기존 요청 브랜치 방식. 등록·후보 조회 → 검토 → 승인/후속 기록을 같은 조사 브랜치에서 수행하고 마지막에 한 PR로 묶는다. 조사 시도 장부 `data/research-outcomes.json`은 연구 상태이며 공연/소속/동일인 사실이 아니다. SQLite 원본 문서에 보존되나 별도 관계형 사실 테이블은 만들지 않는다. 향후 소속 관측과 사건 정형화는 실제 사례가 축적된 뒤 검토한다.


## 최적화 v4 P0 — 실행 경로 분리 및 계측

[전체 설계](optimization-design.md). 기존 요청 형식 유지. getResearchContext/suggestProductionMatches/suggestIdentityLinks/findResearchTasks만으로 구성된 batch는 read-only allowlist에 따라 정본 checkout을 읽고 변경이 없음을 확인한다. 임시 전체 복사/Node 전체 검증/SQLite export/쓰기 lock은 생략한다. 알 수 없는 액션은 실패하고, 쓰기나 혼합 요청은 기존 staged full validation을 유지한다. GitHub 요청은 한 job에서 분류하고 쓰기만 테스트/기준 검증을 수행한다. 요청 제거 커밋을 위해 기존 요청 브랜치 쓰기 권한은 유지한다(main 자동 변경 없음). 원격 query는 커밋 스냅샷 기준이며 로컬에서 동시에 수동 편집하지 않는다. 전체 정본 무결성 보증은 정본 CI의 역할이며 읽기 전용 응답은 전체 검증을 수행했다는 뜻이 아니다.

batch 응답에 metrics 추가: revision(GITHUB_SHA 또는 null), kind, input_actions, expanded_actions(내부 호출 포함), request_bytes(실제 CLI 입력 또는 JSON 직렬화), result_bytes(metrics 제외 JSON 결과), read_calls/files_read/cache_hits/file_bytes(엔진 읽기만), changed_files, phase_ms(stage/compute/validate/export/write), elapsed_ms, status, model_tokens(null: 모델 사용량을 관찰할 수 없음). 실패 시 가능한 범위에서 metrics를 오류 응답에도 포함한다. CI 결과 artifact와 로그를 활용하고 정본에는 실행 지표를 추가하지 않는다. 바이트 수를 토큰 실측으로 해석하지 않는다. 비교 실험용 executeBatch(...,{forceStagedQuery:true}) 옵션은 프로그래밍 인터페이스의 마지막 인자이며 평소에는 사용하지 않는다. 분류 명령: node music-archive/archive-actions.mjs classify REQUEST.json.


### 최적화 v4 P1 — 문맥 재사용과 응답 예산

하나의 batch에서 파생 공연/명부 문맥을 재사용한다. 쓰기 액션 전 무효화하며, 동일인 승인 시 현재 후보 재검증은 유지한다. metrics.context_builds/context_hits로 확인 가능. 동일 이름 후보는 요청 범위에 한쪽 이상 포함된 쌍만 열거하고, 공통 명부 이름은 제작 쌍별 재사용한다. 기존 후보의 등급·해시·정렬 정책은 변경하지 않는다.

getResearchContext의 선택 옵션 sections는 recent_productions, frequent_actor_names, season_snapshots, tasks 중 필요한 항목만 지정한다(기본 모두, []는 단체/집계/주의사항만). tasks를 제외하면 역추적 과제 집계도 수행하지 않는다. 네 읽기 액션에 선택적으로 response_budget_bytes(256–1048576)를 설정할 수 있다. 각 액션 결과 JSON의 실제 UTF-8 바이트 기준이며, 전체 배치/로그/모델 토큰 예산이 아니다. 예산을 넘으면 실제 바이트와 권고 메시지를 덧붙이되 요청된 결과를 그대로 반환한다. strict_response_budget:true를 명시한 경우에만 오류를 반환한다. 근거 및 리뷰 페이지를 임의 절단하거나 승인 범위를 변경하지 않는다. 기존 limit/offset, detail:true, 리뷰 토큰 호환 유지. 기본값 강제 변경 및 snapshot 결합 cursor는 실제 사용 관측 이후 검토한다.


### 최적화 v4 P2 — 조사 목표 연속성

findResearchTasks는 기존 task_key(해당 범위의 해시)를 유지하면서 goal_key(제작·단체, 역추적 통합 후보 ID, 약력 레코드 기반)를 추가한다. 동일한 제작/단체라도 미확보 회차가 줄면 task_key는 바뀌고 goal_key는 유지된다. 역추적 통합 후보 자체가 재편성되면 별도 목표가 될 수 있다. recordResearchOutcome에는 조회 결과의 goal_key를 task_key와 함께 전달한다(기존 기록 호환을 위해 선택 필드). 형식과 kind 일치는 검증하지만 원본 조회 결과를 정확히 복사하는 책임은 호출자에게 있다.

정확히 같은 task_key에만 재시도 유예 권고를 표시한다. 기본적으로 모든 과제를 조회하며 include_deferred:false일 때만 권고 과제를 제외한다. 동일 목표의 다른 범위에서 수행한 가장 최근 시도는 related_attempt 및 관련 범위 수로 제공한다. 이전 검색어/결과를 활용하되 실제 범위 중첩이 확인된 것으로 간주하지 않으며 자동 보류하지 않는다. 조회 시 last_attempt/related_attempt에서 이전 검색어를 확인하고 같은 검색을 반복할 이유가 있는지 판단한다. 기록이 없는 상태에서는 추정 검색 결과를 만들지 않는다.

조사 세션은 실제로 시도한 findResearchTasks의 task_key 및 goal_key를 결과 기록에 함께 보존하고, 확인한 검색어와 발견/미확보/장애/사용자 요청을 기록한다. 새로운 사실은 별도 정본 등록으로 반영한다. 시도 장부의 성과 기록이 쌓이기 전에는 경험적 성공률이나 토큰 대비 수익률을 추정하지 않는다.


### 최적화 원칙 보완 — 탐사 우선

최적화의 목적은 조사량 자체를 줄이는 것이 아니라 같은 자원으로 더 깊고 넓게 조사하는 것이다. P0의 읽기/쓰기 분리와 P1의 캐시·동치 계산 개선은 유지한다. 응답 예산은 기본적으로 권고이며 지정한 페이지/섹션의 내용은 보존한다. P2의 과거 실패/재시도 날짜는 기억과 참고 자료이지 조사 금지 규칙이 아니다. 기본 조회에서 과제를 숨기거나 순서를 바꾸지 않는다. include_deferred:false 및 strict_response_budget:true는 호출자가 명시적으로 선택할 때만 적용한다. 예상 밖의 인물·극단·시대·출처가 발견되면 범위를 자유롭게 넓히고, 기존 과제 목록 밖의 조사 및 원본 열람도 허용한다. 연구자의 자유와 정본의 무결성은 별개다. 출처 검증, 동일인 승인, 쓰기 검증, 자료 이용권 규칙은 계속 유지한다. P3는 연구 제어자가 아니라 선택 가능한 추천 도구로 설계하고, 실제 시도 기록이 쌓일 때까지 구현을 보류한다.

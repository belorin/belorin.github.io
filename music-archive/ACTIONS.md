# 아카이브 에이전트 액션 계약

AI가 정본 JSON 전체를 직접 고치는 대신 작은 선언형 액션 배열을 쓰고, CLI가 ID 검색·중복 검사·manifest 등록·전체 검증을 맡는다. 데이터 규칙은 [README.md](README.md), 도입 경위는 [CHANGELOG.md](CHANGELOG.md)를 따른다. 액션은 판단을 대신하지 않는다: 검색 결과는 후보이고, 원자료·동일인 판정·실제 출연 여부는 연구자가 책임진다.

## 1. 기본 원리와 쓰기 액션

CLI는 정확한 ID 검색, 자료 URL 중복 검사, 철회된 ID 재사용 방지, 인용 공유/분리, manifest 등록, 검증을 담당한다.

### 로컬 CLI

```sh
node music-archive/archive-actions.mjs find person 윤희철 20
node music-archive/archive-actions.mjs find concert 햄릿 10
node music-archive/archive-actions.mjs find source 'https://example.org/' 10
node music-archive/archive-actions.mjs batch /tmp/archive-request.json
node music-archive/archive-actions.mjs batch /tmp/archive-request.json --apply
node --test music-archive/test-archive-actions.mjs
```

find의 종류: person(인물 등록부+출연+제작 크레딧), record, credit, concert, source, work, ensemble, venue. 기본 20건, 최대 100건; total로 누락 여부를 확인한다. 공연 검색은 ID/제목/날짜/단체 ID/작품 ID를 대상으로 한다. 전역 검색 이후 필요한 기존 정본 파일만 읽는다. batch는 기본 dry-run이며 임시 복사본의 전체 정본 검증을 통과한 경우에만 --apply로 실제 파일을 변경한다. 결과에는 조작 수, 변경 파일 경로, ID만 반환한다. 데이터 변경은 한 Git 커밋으로 묶고 push 충돌 시 최신 main에서 재검증한다. 로컬 lock은 다른 액션 프로세스만 막는다. 수동 편집과 동시에 실행하지 않는다. 여러 파일의 파일시스템 쓰기는 Git 커밋 수준의 원자성과 다르므로 커밋 전 검토한다.

### 입력 계약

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
- updateEnsemble: id, changes, expect. region·aliases·wiki_ids·name 같은 단일 값만 고친다. profile·lifecycle·leadership·venue_links·merged_ids는 막혀 있다.
- addEnsembleEvent: ensemble_id, field(lifecycle/leadership/venue_links), value. value에는 evidence가 1개 이상 있어야 하며 README의 단체 등록부 스키마를 따른다. 같은 내용은 no-op이고, 기존 관측을 고치거나 지우지 않는다.
- addEnsembleRelation: value에 type/a/b/status/evidence(id 생략). ID는 `er-NNNN`으로 순서대로 부여된다. 같은 type·방향(대칭 관계는 양방향)의 관계가 이미 있으면 내용이 같을 때 기존 ID를 돌려주고, 다르면 오류다.
- addConcert: value에 id/date/title/ensemble_ids/work_ids, 제작이면 production_id/session_number; 기존 근거 필드(source_url 등)를 평평하게 제공하면 자동 분리. 같은 자료와 근거 조합은 제작 파일에서 같은 citation_id 재사용. 여러 회차의 근거가 다르면 인용 분리. 기존 회차 ID의 변경은 updateConcert 사용.
- updateConcert: id, changes, expect(변경 필드별 예상 기존 값). 근거 변경은 evidence 객체와 expectCitation(기존 citation_id 또는 null); 기존 공유 인용을 제자리 수정하지 않는다.
- addRoster: value에 기존 명부 스키마(출처, 단체, 회차/시즌, records 등). addRecord: roster_id와 value(안정 ID, 이름, part, category); person_id=null, attendance=unverified, role=null 기본값. updateRecord: roster_id/id/changes/expect.
- addProductionCredits: value에 기존 제작 크레딧 파일 구조. addCredit: production_id와 기존 크레딧 스키마 value. addIdentityLink: value에 a/b/status/reason/evidence; 이전 판정을 덮어쓰지 않는다. addReverseBatch: value에 기존 역추적 배치 구조.
- 동일 ID와 동일 내용의 신규 등록은 no-op. 동일 ID의 다른 내용은 오류. 수정은 기존 값 명시가 필수(누락과 null은 기대값 비교에서 동일 취급). 선택적 as로 액션 결과 ID를 이름에 저장하고 뒤의 액션 값에서 "$이름"으로 참조할 수 있다. 자동 인물 병합, 단체 병합, 기록 삭제, 권리 철회, 기존 역추적 회차의 변경은 액션으로 하지 않는다.
- 근거의 사실 정확성, 다른 ID에 숨은 중복 제작·동명이인, 자료 이용 권한은 자동 검증이 해결하지 않는다. 명시적 확인과 원본 연구 규칙을 계속 적용한다.

### GitHub만 쓸 수 있는 에이전트 (요청 브랜치)

CLI를 직접 실행할 수 없어도 GitHub Actions로 동일한 액션을 처리할 수 있다. 이 기능은 코드 PR이 main에 병합된 뒤 사용한다.

1. 최신 main으로부터 고유 브랜치 archive-request/<조사ID>를 생성한다.
2. 위 JSON 배열만 music-archive/action-request.json에 신규 커밋한다. 프로그램 코드를 함께 수정하지 않는다.
3. Archive action layer 워크플로가 해당 브랜치에서 테스트/전체 정본 검증/액션 실행을 수행한다. 일반 요청에서 SQLite export는 수행하지 않는다. 성공하면 봇이 정본 변경과 요청 파일 제거를 한 커밋으로 해당 브랜치에 저장한다. 결과 artifact 및 GitHub Actions 로그를 확인한다. 실패 시 브랜치에는 미처리 요청만 남는다.
4. 결과 커밋과 diff를 확인하고 main에 대한 PR을 만든다. main 자동 병합은 하지 않는다. 같은 브랜치에서 미처리 요청을 중복 제출하지 않는다. 오래된 요청 브랜치는 최신 main에서 재실행하고 판정 충돌을 해결한다.

읽기는 기존 배포 검색 색인으로 후보를 좁히되 배포 지연을 고려해 최신 main의 원본을 확인한다. 로컬 또는 GitHub Actions 내부에서만 큰 정본 전체가 검증용으로 로딩된다. 성공 결과/오류 메시지만 모델에 전달하는 것이 목적이다. 토큰 절감량은 추후 실제 같은 조사량의 비교로 측정한다.

## 2. 연구 후보와 복합 등록

이 단계의 기능은 조사 판단을 대체하지 않고, 기계적으로 반복할 후보 검색과 입력을 압축한다.

### suggestIdentityLinks → 검토 → acceptIdentityLinks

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

### registerPerformance — 복합 등록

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

새 작품/단체/장소는 value.works/ensembles/venues에 원 스키마 객체를 제공한다. 공유 필드에 날짜·회차 ID 금지; sessions에 실제 확인된 일정 또는 기간 앵커만 입력. date는 YYYY, YYYY-MM, YYYY-MM-DD 허용. 연·월 단위는 session_count_unknown:true 및 time 생략 필수. 일자 정밀화는 updateConcert로 같은 ID에 반영한다. 공연별 자료와 정보가 다른 경우 해당 회차에서 덮어쓴다. entries는 [이름, 배역/파트, category(생략 시 actor)]이고 원래 records 객체도 사용 가능. 명부 적용 회차는 concert_id 및 명시적 applies_to_concert_ids만 사용하며 전체 회차로 자동 확장하지 않는다. 제작 크레딧은 value.credits에 source와 기존 credits 배열을 제공하며 title을 자동 보충한다. 출처 공유는 회차 자료/인용 계층에 적용되며 명부 출처는 별도 명시한다. 같은 ID의 다른 내용은 충돌로 중단. 묶음은 기존 검증 절차에 따라 적용한다. 기존 addProductionCredits에도 title 누락 검사를 추가했다.

### findResearchTasks — 다음 조사 대상 조회

```sh
echo '{"kinds":["missing_cast","reverse_lead","profile_work"],"ensemble_id":"theatre-y","limit":10}' | node music-archive/archive-actions.mjs findResearchTasks -
```

GitHub 요청에서도 {"op":"findResearchTasks",...} 사용 가능. from_year/to_year 및 ensemble_id는 선택 사항(기간이 불명확하면 연도 필터 결과에서 제외). missing_cast는 연극/뮤지컬의 회차·단체에 연결된 배우 명부가 없는 항목을 제작·단체별로 묶는다. reverse_lead는 통합 장부의 open 및 unreviewed만 보여 준다. registered/human/discarded는 include_deferred:true에서도 제외된다. 이는 조회 결과의 토큰 절감이며 원본 역추적 파일의 기계적 로딩을 제거하는 변경은 아니다. profile_work는 기존 약력 작품 중 역추적 장부에 후보/매칭이 없는 작품만 표시한다. 이미 등록된 lead의 잔여 조사 사항까지 자동 추적하는 기능은 아직 없다. 이들은 조사 우선순위 후보이지 기록 부재나 공연 미개최의 확정이 아니다. 출력 제한/offset은 연결 후보와 같다.

## 3. 조사 문맥·시도 장부·보강 메모

정본 및 판정 원칙은 그대로다. 사건 스키마나 인물 자동 병합은 없다.

- `getResearchContext`: ensemble_id 필수, limit 1–30(기본 12). 해당 단체의 제작/일정/공연 명부/시즌 명부 수, 최근 제작 ID·경로·기간·명부 ID, 반복 출연 표기 이름, 시즌 명부의 직책 표기와 출처, 미해결 조사 과제를 제한된 크기로 반환한다. 동일 이름은 동일인 또는 소속을 의미하지 않는다. 개별 제작/명부는 필요할 때만 정본을 열람한다.
- `suggestProductionMatches`: title 필수(정규화 후 2자 이상), ensemble_id/date 선택, limit/offset. 제목과 연결 작품명, 극단, 날짜 범위의 최소 간격을 비교한다. date는 연·월·일 정밀도 허용. date_overlap_only가 true이면 0일 간격은 날짜 범위 중첩일 뿐 동일 일자 확정이 아니다. 검색 액션은 자동 병합하지 않지만 연구자는 날짜 범위 중첩과 작품·단체·제작진·장소·행사 등 근거를 종합하여 동일성이 합리적으로 지지되면 기존 ID로 적극 통합한다. updateConcert 및 출처 보강으로 정밀화하며, 모든 필드 일치나 정확한 일자를 선결조건으로 삼지 않는다. 이미 중복 등록된 ID는 참조 이관과 안정 ID 검증을 거쳐 정리한다. 기간 앵커와 실제 회차는 계속 구별한다.
- `findResearchTasks`: 각 항목에 task_key를 반환한다. 제작·단체·미확보 회차 또는 미확인 약력 작품의 범위가 달라지면 다른 키가 나온다. 전체 조회와 단체별 조회에서 동일한 미확보 범위는 같은 키를 유지하며 공동제작 상대 단체의 과제를 함께 숨기지 않는다. 기존 limit/offset 유지. as_of는 YYYY-MM-DD(기본 UTC 오늘), 보류 과제도 기본 조회하며, include_deferred:false일 때만 제외한다. total은 필터 적용 후 수, all_total은 전체, deferred는 재시도 유예 권고 수.
- `recordResearchOutcome`: value의 id는 안정적인 조사 시도 ID(같은 내용 재실행은 no-op), task_key는 실제 조회 결과, checked_on은 실제 조사일, status는 not_found/blocked/needs_user/found/retry, note는 결과 및 이유. queries(최대 20개) 및 기존 등록 source_ids(최대 20개)는 선택. not_found는 기본 30일, blocked는 7일 뒤 재조회 권고; retry_on으로 변경 가능. needs_user는 retry_on 없으면 기한 미정 권고, retry로 해제. 새 단서가 있으면 언제든 조사할 수 있다. found는 사실 등록을 대체하지 않고 여전히 부족한 과제는 숨기지 않는다. 조사 실패는 자료의 부재를 확정하지 않는다. 공개 이용 제한 자료 링크나 비공개 정보는 장부에도 남기지 않는다.
- `appendNote`: target roster/concert/record, id, text, source:{url,type?,accessed_on?}. record는 roster_id 및 기존 profile_note 필수. source URL을 등록하고 메모에 [src-…] 참조를 추가, 기존 문장은 보존한다. 같은 내용 재실행은 중복 추가하지 않는다. concert는 지정 회차의 인용만 분리/재사용하며 다른 공유 회차를 수정하지 않는다. 아직 범용 사건 객체가 아닌 메모 축적용.
- 쓰기 액션 batch(dry-run 포함)는 임시 복사본에서 Node 정본 검증을 통과한 후에만 적용한다. SQLite 내보내기는 기본 생략하며 exporter 검증이 필요한 경우에만 CLI `batch FILE --validate-sqlite` (적용 시 `--apply` 추가) 또는 `executeBatch(...,{validateSqlite:true})`로 요청한다. 이때만 로컬 Python 3가 필요하며 `ARCHIVE_PYTHON`으로 실행 파일을 지정할 수 있다. 정본 기반 분석용 SQLite는 main의 `Performing arts archive validation` 수동 실행(`export_sqlite=true`)으로 생성하거나 동일 SHA의 기존 artifact를 재사용한다. 간략 entries와 addRecord의 printed_mark 기본값은 null.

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

## 4. 실행 경로와 계측

[전체 설계](optimization-design.md). 기존 요청 형식 유지. getResearchContext/suggestProductionMatches/suggestIdentityLinks/findResearchTasks만으로 구성된 batch는 read-only allowlist에 따라 정본 checkout을 읽고 변경이 없음을 확인한다. 임시 전체 복사/Node 전체 검증/SQLite export/쓰기 lock은 생략한다. 알 수 없는 액션은 실패하고, 쓰기나 혼합 요청은 staged Node 정본 검증을 유지하고 SQLite export는 명시 요청으로만 수행한다. GitHub 요청은 한 job에서 분류하고 쓰기만 테스트/기준 검증을 수행한다. 요청 제거 커밋을 위해 기존 요청 브랜치 쓰기 권한은 유지한다(main 자동 변경 없음). 원격 query는 커밋 스냅샷 기준이며 로컬에서 동시에 수동 편집하지 않는다. 전체 정본 무결성 보증은 정본 CI의 역할이며 읽기 전용 응답은 전체 검증을 수행했다는 뜻이 아니다.

batch 응답에 metrics 추가: revision(GITHUB_SHA 또는 null), kind, input_actions, expanded_actions(내부 호출 포함), request_bytes(실제 CLI 입력 또는 JSON 직렬화), result_bytes(metrics 제외 JSON 결과), read_calls/files_read/cache_hits/file_bytes(엔진 읽기만), changed_files, phase_ms(stage/compute/validate/export/write; export는 명시적으로 실행한 경우만), elapsed_ms, status, model_tokens(null: 모델 사용량을 관찰할 수 없음). 실패 시 가능한 범위에서 metrics를 오류 응답에도 포함한다. CI 결과 artifact와 로그를 활용하고 정본에는 실행 지표를 추가하지 않는다. 바이트 수를 토큰 실측으로 해석하지 않는다. 비교 실험용 executeBatch(...,{forceStagedQuery:true}) 옵션은 프로그래밍 인터페이스의 마지막 인자이며 평소에는 사용하지 않는다. 분류 명령: node music-archive/archive-actions.mjs classify REQUEST.json.

### 문맥 재사용과 응답 예산

하나의 batch에서 파생 공연/명부 문맥을 재사용한다. 쓰기 액션 전 무효화하며, 동일인 승인 시 현재 후보 재검증은 유지한다. metrics.context_builds/context_hits로 확인 가능. 동일 이름 후보는 요청 범위에 한쪽 이상 포함된 쌍만 열거하고, 공통 명부 이름은 제작 쌍별 재사용한다. 기존 후보의 등급·해시·정렬 정책은 변경하지 않는다.

getResearchContext의 선택 옵션 sections는 recent_productions, frequent_actor_names, season_snapshots, tasks 중 필요한 항목만 지정한다(기본 모두, []는 단체/집계/주의사항만). tasks를 제외하면 역추적 과제 집계도 수행하지 않는다. 네 읽기 액션에 선택적으로 response_budget_bytes(256–1048576)를 설정할 수 있다. 각 액션 결과 JSON의 실제 UTF-8 바이트 기준이며, 전체 배치/로그/모델 토큰 예산이 아니다. 예산을 넘으면 실제 바이트와 권고 메시지를 덧붙이되 요청된 결과를 그대로 반환한다. strict_response_budget:true를 명시한 경우에만 오류를 반환한다. 근거 및 리뷰 페이지를 임의 절단하거나 승인 범위를 변경하지 않는다. 기존 limit/offset, detail:true, 리뷰 토큰 호환 유지. 기본값 강제 변경 및 snapshot 결합 cursor는 실제 사용 관측 이후 검토한다.

### 조사 목표 연속성 (task_key·goal_key)

findResearchTasks는 기존 task_key(해당 범위의 해시)를 유지하면서 goal_key(제작·단체, 역추적 통합 후보 ID, 약력 레코드 기반)를 추가한다. 동일한 제작/단체라도 미확보 회차가 줄면 task_key는 바뀌고 goal_key는 유지된다. 역추적 통합 후보 자체가 재편성되면 별도 목표가 될 수 있다. recordResearchOutcome에는 조회 결과의 goal_key를 task_key와 함께 전달한다(기존 기록 호환을 위해 선택 필드). 형식과 kind 일치는 검증하지만 원본 조회 결과를 정확히 복사하는 책임은 호출자에게 있다.

정확히 같은 task_key에만 재시도 유예 권고를 표시한다. 기본적으로 모든 과제를 조회하며 include_deferred:false일 때만 권고 과제를 제외한다. 동일 목표의 다른 범위에서 수행한 가장 최근 시도는 related_attempt 및 관련 범위 수로 제공한다. 이전 검색어/결과를 활용하되 실제 범위 중첩이 확인된 것으로 간주하지 않으며 자동 보류하지 않는다. 조회 시 last_attempt/related_attempt에서 이전 검색어를 확인하고 같은 검색을 반복할 이유가 있는지 판단한다. 기록이 없는 상태에서는 추정 검색 결과를 만들지 않는다.

조사 세션은 실제로 시도한 findResearchTasks의 task_key 및 goal_key를 결과 기록에 함께 보존하고, 확인한 검색어와 발견/미확보/장애/사용자 요청을 기록한다. 새로운 사실은 별도 정본 등록으로 반영한다. 시도 장부의 성과 기록이 쌓이기 전에는 경험적 성공률이나 토큰 대비 수익률을 추정하지 않는다.

### 원칙 — 탐사 우선

최적화의 목적은 조사량 자체를 줄이는 것이 아니라 같은 자원으로 더 깊고 넓게 조사하는 것이다. 읽기/쓰기 분리와 캐시·동치 계산은 유지한다. 응답 예산은 기본적으로 권고이며 지정한 페이지/섹션의 내용은 보존한다. 과거 실패/재시도 날짜는 기억과 참고 자료이지 조사 금지 규칙이 아니다. 기본 조회에서 과제를 숨기거나 순서를 바꾸지 않는다. include_deferred:false 및 strict_response_budget:true는 호출자가 명시적으로 선택할 때만 적용한다. 예상 밖의 인물·극단·시대·출처가 발견되면 범위를 자유롭게 넓히고, 기존 과제 목록 밖의 조사 및 원본 열람도 허용한다. 연구자의 자유와 정본의 무결성은 별개다. 출처 검증, 동일인 승인, 쓰기 검증, 자료 이용권 규칙은 계속 유지한다. 다음 단계의 추천 도구는 연구 제어자가 아니라 선택 가능한 도구로 설계하며, 실제 시도 기록이 쌓일 때까지 구현을 보류한다.

`findResearchTasks`에서 `kinds:["missing_date"]`를 선택하면 연·월 단위 공연 기록을 반환한다. 기본 조회 종류와 순서는 바꾸지 않는다.

## 집중 조사 — 특정 배우·제작·과제 직접 조회

기존 탐색 액션은 유지한다. 대상을 결정한 후에는 전체 극단 과제 목록을 다시 요청하지 않는다. 다음 네 읽기 전용 액션은 정본을 변경하지 않으며 공통 응답 예산 옵션을 지원한다.

```json
[
  {"op":"getPersonContext","name":"윤희철","from_year":1980,"to_year":2000,"sections":["appearances","gaps","profiles","tasks"],"limit":10},
  {"op":"getProductionContext","production_id":"EXISTING_PRODUCTION_ID","sections":["cast","tasks"],"limit":10},
  {"op":"getResearchTask","task_key":"ACTUAL_TASK_KEY","target_id":"EXISTING_PRODUCTION_ID"},
  {"op":"getResearchGoal","goal_key":"ACTUAL_GOAL_KEY","target_id":"EXISTING_PRODUCTION_ID","history_limit":5}
]
```

- `getPersonContext`: name(정규화한 정확한 표기), person_id(명시적으로 연결된 레코드), record_id(그 기록만) 중 하나 필수. 이름 일치는 동일인 확정이 아니다. ensemble_id/from_year/to_year는 선택. sections 기본 appearances, gaps; 선택 profiles, credits, memberships, tasks. tasks는 선택 레코드와 관련된 미확인 약력·역추적만 반환하며 해당 극단의 전체 미확보 명부를 포함하지 않는다. 출연 공백은 전체 필터 결과의 관측 연도 사이에서 계산하고 페이지와 무관하다. 경력 중단이나 최초/최종 활동 확정이 아니며 소속·제작진 활동은 별도 표시한다.
- `getProductionContext`: production_id(단독 공연이면 해당 ID) 필수. sections 기본 schedules, cast; 선택 credits, sources, tasks. ensemble_id는 해당 단체 명부/과제 범위 제한. 지정 제작의 원본과 연관 명부만 결과에 포함한다. 출처는 원문 인용 구조와 참조 ID를 보존. 공동제작의 각 단체 과제는 독립이다.
- `getResearchTask`: 실제 task_key 필수. 정확한 현재 과제 하나 또는 null. 이미 바뀐 키는 이전 시도 이력으로 확인하며 null을 해결 확정으로 해석하지 않는다. 연도 필터로 생성한 키라면 동일 필터를 재사용한다.
- `getResearchGoal`: 실제 goal_key 필수. 현재 과제 범위와 과거 시도를 구별해 반환한다. history_limit/history_offset으로 시도 이력을 별도 페이지화한다. getResearchTask/getResearchGoal은 target_id(해당 제작 ID)와 ensemble_id 등을 함께 제공하면 범위를 더 좁힐 수 있다. 해시 키만으로 원본 경로를 역산할 수는 없다.
- `findResearchTasks`의 선택적 target_id, task_key, goal_key, record_ids 필터도 지원한다. target_id는 해당 과제 종류의 원래 ID이며, record_ids는 약력 및 역추적 유형에 적용한다. 기존 task_key/goal_key 해시와 정렬, 기본 조회 정책은 유지한다. missing_date도 조사 시도 기록이 가능하다.
- limit/offset은 각 요청 섹션의 페이지에 적용된다(공백 및 집계는 페이지와 무관). 응답 예산은 기존처럼 권고이며 강제 제한은 명시적으로 선택한다. 정확한 정본 리비전의 선택적 파생 검색 색인이 있으면 인물·제작 조회에 사용한다. 없으면 기존 전체 명부 스캔으로 되돌아간다. 역추적 조회 및 해시 키 단독 조회에는 공통 문맥 생성이 필요할 수 있다. 제작 직접 조회는 전체 공연 파일 읽기를 피한다. 실제 파일 읽기량·응답량은 metrics로 구별한다.
- GitHub 액션의 전체 결과는 archive-action-result artifact로 확인한다. 작업 로그에는 요약만 표시하며 원본 결과 및 오류는 artifact에 보존한다.

## 분석용 SQLite 요청 (필요할 때만)

1. 분석 대상 main의 정확한 SHA를 확인한다. 같은 SHA의 기존 `music-archive-sqlite-<SHA>` artifact가 있으면 재사용한다.
2. 없으면 수동 워크플로 실행 또는 GitHub 전용 요청: 해당 SHA에서 고유 `archive-sqlite/<요청ID>` 브랜치를 만들고 `music-archive/sqlite-request.txt`에 그 40자리 SHA 한 줄만 신규 커밋한다(다른 파일 변경 금지).
3. `Archive SQLite on-demand request`가 요청 커밋의 부모 SHA와 변경 파일을 검사한 뒤 부모 정본을 checkout하고 검증·export한다. 결과 artifact 이름과 내부 `archive_metadata.source_commit`은 요청 커밋이 아닌 분석 대상 SHA다. 90일 보관. 요청 브랜치는 main에 병합하지 않는다.
4. 등록·정정·배포·일반 PR 검증에서는 SQLite를 생성하지 않는다. exporter 자체를 점검하는 경우 명시적 `--validate-sqlite` 또는 수동 export를 사용한다.

## CI 중복 제거 (2026-12-05)

요청 실행은 액션 엔진의 staged 정본 검증을 사용한다. 매 요청 전에 같은 정본을 다시 검증하거나 프로그램 단위 테스트를 반복하지 않는다. PR/main의 아카이브 CI는 실제 정본 검증·인물/극단/장소의 실데이터 회귀 검사·안정 ID 검사를 유지한다. 프로그램 및 워크플로 변경이나 수동 전체 실행에서만 별도 fixture/통합 테스트를 실행한다. 안정 ID 검사는 manifest 전체와 Git diff에 나타난 기존 공연 파일의 citation prefix만 대조하며 `--full`로 전체 비교할 수 있다. 배포는 게시 전 정본 검증 및 실제 파생물 생성을 유지하되 별도 CI와 중복된 회귀 테스트는 하지 않는다.

## 집중 조회의 실행 최적화 (2026-12-05)

- 공연 수정은 공연 ID 및 하이픈 접두사로 제작/단독 파일을 먼저 찾고 실제 회차 ID를 검사한다. 관례와 다른 ID는 기존 manifest 전수 탐색으로 대체한다.
- 조회 전용 batch는 깊게 동결된 JSON 객체를 사용하며 쓰기 op를 거부한다. 읽은 원문을 다시 파싱해 비교하지 않는다. 쓰기 또는 혼합 batch는 기존 원본 비교/임시 정본 검증/롤백을 유지한다.
- 기존 Pages 파생물 생성에서 이미 읽은 공연·명부·크레딧을 사용해 query-index.json(파일 경로 탐색용)을 추가한다. 이름, person_id, record_id, 회차→명부, 정규화 제목을 색인화한다. 이름 일치를 동일인 판정으로 사용하지 않으며 결과는 정본 파일을 다시 확인한다.
- 조회 시 색인 스키마와 깨끗한 Git data tree SHA가 정확히 같은 경우만 사용한다. 다른 리비전, dirty 작업본, 파일 미존재, 형식 오류, 네트워크 오류는 기존 조회로 대체한다. 쓰기/혼합 배치 및 역추적 전체 문맥에는 이 색인을 강제하지 않는다. 로컬의 선택적 ARCHIVE_QUERY_INDEX_FILE은 신뢰하는 배포에서 내려받은 색인 파일 경로다. ARCHIVE_QUERY_INDEX_REMOTE=1은 공개 Pages 색인을 사용한다(짧은 타임아웃); 기본 로컬 CLI는 네트워크에 접근하지 않는다. GitHub 요청 workflow는 기본 로컬 스캔을 유지하며 저장소 변수 ARCHIVE_QUERY_INDEX_REMOTE=1로 원격 조회를 선택할 수 있다. 실측에서 로컬 스캔 자체는 수십 ms이므로 요청마다 원격 색인을 강제로 내려받지 않는다. 파이처럼 반복 조회하는 실행 환경에서는 동일 리비전의 로컬 색인을 재사용하는 편이 낫다.
- 정본 수정 후 별도 색인 워크플로를 실행하지 않는다. 정상 사이트 배포 때 함께 생성한다. 아직 배포되지 않은 정본은 스캔으로 처리한다. metrics.query_index_used 및 preimage_reparses, files_read로 관측하며 실제 속도는 네트워크와 파일시스템에 따라 다르다.

## 출처 열람·단서 기억 (2026-12-06)

정본에 없다고 미조사로 간주하지 않는다. `data/source-reviews.json`은 과제별 research-outcomes 및 역추적 장부를 대체하지 않는 출처별 조사 기억이다. 사실은 정본으로, 확인한 범위와 잔여 단서는 출처 리뷰로 보존한다. 원문·사진·이용 제한 자료/링크를 복제하지 않는다.

- `getSourceContext`: source_id, url(정확한 URL), identifier("isbn:..." 또는 "doi:..."), query(자료 제목·단서 제목 부분 검색) 중 하나. 알려진 동일 source ID/서지 식별자로 관련 열람 이력을 묶는다. 등록된 적 없는 URL이나 일치하지 않는 서지에는 결과가 없을 수 있다. 이전 열람 범위와 단서의 최신 상태를 함께 반환한다.
- `recordSourceReview`: value.id(안정 ID), title, checked_on(이번 대조일), scope(실제로 본 범위), note, sources:[{url,type,accessed_on?}] 또는 기존 source_ids, identifiers 선택, leads:[{id,title,status,production_ids,note}]. 같은 ID의 동일 내용은 no-op, 다른 내용은 충돌. 새로운 관측/상태 변경은 새 review ID와 기존 lead ID를 사용한다. 등록된 단서는 실재하는 제작/단독공연 ID를 연결한다. registered는 해당 단서의 정본 반영이며 출처 전체나 모든 배역의 조사 완료를 뜻하지 않는다.
- `findResearchLeads`: query 선택, statuses 기본 ["open","partial"], human/registered/discarded는 명시 시에만 반환. 모든 조회는 limit/offset 및 기존 권고형 response_budget_bytes 지원. 최신 단서 상태는 checked_on 및 동일 날짜의 장부 추가 순서로 결정. 이력은 삭제하지 않는다.
- **조사 종료 계약:** (1) 이번 조사 범위에서 열린 archive 관련 PR 및 미처리 단서 중 관련 항목만 확인, (2) 찾은 출처는 기존 리뷰와 대조하되 새로운 범위는 자유롭게 조사, (3) 확인한 사실의 정본 등록과 출처 리뷰를 가능하면 같은 batch에 포함, 미등록 단서는 open/partial/human/discarded와 구체적 사유로 저장, (4) CI 성공 후 main 병합을 확인하고 충돌 시 원 요청을 최신 main에서 재검증하여 회수; 이전 PR은 대체 병합 확인 후 종료, (5) 종료 보고는 main에 실제 반영된 것과 아직 PR/단서 상태인 것을 분리한다. 모든 결과를 대화에만 남겨서는 안 된다. 기계적인 추가 조사 제한, 전수 출처 장부 읽기, 매번 SQLite 생성은 하지 않는다.
- 기존 자료 회수에서 확인한 일부 리뷰를 초기 이관했다. 이전 대화 전체를 전수 복구했다는 의미는 아니다. 이미 있는 H1/H2/H3·역추적 장부에 중복된 요청을 만들지 않고 해당 상태와 참조를 활용한다.

예시:
```json
[
 {"op":"getSourceContext","identifier":"isbn:9788957863930","limit":10},
 {"op":"findResearchLeads","query":"파랑새","limit":10}
]
```

### retireTransferredLeads

- `{ "op": "retireTransferredLeads", "value": { "lead_ids": ["existing-registered-lead-id"] } }` — 정본 이관을 마친 조사 단서 정리. 최신 상태가 registered이며 모든 대상 제작이 존재하고, 이전 상태를 포함한 원문 단서·출처 ID·검토 범위가 대표 공연의 인용 메모에 정확히 이관됐음을 검증한 후에만 모든 해당 임시 관측을 삭제한다. 식별자가 있는 출처 리뷰 및 다른 미처리 단서는 유지한다. 미처리 단서나 근거 누락은 배치 전체 실패. 원본 자료 및 출처 레지스트리는 삭제하지 않는다. 최대 100개 단서/액션.

### 출처별 작품 표기 검색

`findSourceWorks`는 `query` 또는 대표 `source_id`가 필요한 읽기 액션이다. 작품·단체·인명·배역·시기·장소·미확인·상충 표현을 검색하며 `offset`과 `limit`으로 나눠 읽는다. 취소 공지는 `cancelled`, 연기 공지는 `postponed`를 검색하고 결과의 `notice_status`를 확인한다. `reported_as`는 제공 자료의 분류이고 현재 작업 상태와 무관하다. 전사가 검수 대기 중인 표기를 특정 회차의 출연 근거로 승격하지 않는다.

```sh
echo '{"query":"최준서","limit":3}' | node music-archive/archive-actions.mjs findSourceWorks -
```

### Muse 최종 대조의 출처 기록

`findSourceWorks`의 `evidence_kind`로 출처 기록을 분류해 조회할 수 있다. 예를 들어 `{"op":"findSourceWorks","evidence_kind":"access_failure","limit":20}`은 원문 접근에 실패한 기록을 반환한다. `date_unresolved`는 일정 미확정, `attribution_unresolved`는 작품·단체·인물 등 귀속 미확정, `series_reference`는 복수 일정·시즌·예고 비교, `award_reference`는 수상 기록, `career_reference`는 경력, `broadcast`는 방송 자료다. 이 분류는 공연 등록이나 출연 판정을 뜻하지 않는다. SQLite의 `source_work_citation.evidence_kind`에서도 같은 값으로 조회한다. 이전 이관분은 이 필드가 없으므로 제목이나 사람 이름으로도 검색한다.

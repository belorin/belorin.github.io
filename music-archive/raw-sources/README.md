# 조사 원본 자료 저장소

2026-12-01. 정본 `../data/`와 별개인 원본 자료 보관소. 전체 CSV/XLSX를 모델 컨텍스트에 넣거나 웹 UI 초기 로딩에 포함하지 않는다. 필요한 경우에만 프로그램으로 읽어 지역·장르·연번·날짜 등을 필터링하고 관련 행을 확인한다. 원본은 변경하지 않는다.

## 원본 목록

세 CSV와 XLSX는 공공데이터포털에서 이용허락범위 제한 없음으로 확인했으며 사용자 제공 원본의 크기·SHA-256을 확인했다. CSV는 행 수·인코딩도, XLSX는 ZIP 무결성 및 23개 시트도 확인했다. 현재 원본 바이트는 ChatGPT Library의 `/공연예술 아카이브/원본자료/`에 저장되어 있다. GitHub 연결 도구의 로컬 바이너리 업로드 미지원 및 실행 환경 DNS 실패로 이 Git 저장소에는 아직 원본 바이트를 넣지 못했다. 아래 파일명은 실제 Library 저장명이며 저장소에 존재한다고 가정하지 않는다. 조회 시 저장소에 파일이 있으면 그 파일을 우선 사용하고, 없으면 Library 폴더에서 정확한 파일을 찾아 materialize한다. 이미 제공된 자료를 반복 요청하지 않는다.

| 파일명 | 출처 | 행(헤더 제외) | 인코딩 | 바이트 |
|---|---|---:|---|---:|
| arko-yearbook-performances-2006.csv | [15097637](https://www.data.go.kr/data/15097637/fileData.do) | 73558 | UTF-8 BOM | 14800219 |
| gwangju-arts-center-2024.csv | [3036271](https://www.data.go.kr/data/3036271/fileData.do) | 8461 | CP949 | 538023 |
| arko-yearbook-events-2006.csv | [15097015](https://www.data.go.kr/data/15097015/fileData.do) | 1325 | UTF-8 BOM | 379168 |
| arko-yearbook-2006-performing-arts-2.xlsx | [15076530](https://www.data.go.kr/data/15076530/fileData.do?recommendDataYn=Y) | 23개 시트 (포털 표기 7,329행) | XLSX | 544635 |

## 원본 SHA-256

```
059485a233db9360df0098c5c37b3b0b60d561f9fc397811ffc759aa1148915d  arko-yearbook-performances-2006.csv
cf194fe39675e52a325355267e735fcab769da30117de58cc5dc16b074f0bb14  gwangju-arts-center-2024.csv
bc6ae089ef10ab21f8aa10b1b94c2dbfdc8137053e8312c784d5576a0f5292c4  arko-yearbook-events-2006.csv
fa53b65931e060eea76240f71beaa0ec8d11ca4246cfe5467381886b494bf9bb  arko-yearbook-2006-performing-arts-2.xlsx
```

## 사용 원칙

- 원본 CSV를 직접 구조화된 정본으로 간주하지 않는다. 원본 연번 또는 공연장 CSV의 헤더 제외 0기준 행 번호와 출처를 보존한다.
- 행 번호 대조 시 CSV 파서 사용(쉼표·따옴표·개행 고려). 원본 인코딩과 행 순서를 변경하지 않는다.
- 향후 이 폴더에 원본 4개를 넣거나 `music-archive-raw-sources.zip`으로 보관할 수 있다. ZIP은 필요할 때만 압축 해제하며, 위 SHA-256으로 원본 동일성을 검사한다. GitHub Pages 공개 배포와 기본 연구 컨텍스트에서 원본 폴더를 제외하는 것을 권장한다.
- 공연행사정보는 행사 기간·주최·편성의 독립 대조용 자료이며 개별 공연의 실제 일시·출연 증명과 구별한다. 아직 정본에 전수 등록하지 않았다.

- 2006 문예연감 공연예술 2 XLSX는 2026-12-06 사용자 제공 원본을 Library에 보존했다. 재요청하지 않는다. 시트별 실제 행과 열을 읽어 기존 편람 CSV와 대조할 때만 materialize한다. 아직 정본 추출·대조는 하지 않았다.

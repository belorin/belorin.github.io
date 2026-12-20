# 『광주·전남 연극사』 사진 등록분 검수 1차 (2026-12-20)

기준 main: `60fc21ffab444fbd37bcbaf6d61538d4c7dec48b` (#234 병합). 사진 p.260–311, 52장 확보. 사진 자체 비게시. CI [검사 로그](https://github.com/belorin/belorin.github.io/actions/runs/50591632393), 임시 검수 PR #235는 정본 변경 없이 실행하며 병합하지 않는다.

## 자동 후보 검사 범위 및 한계

연극 공연 2,752건, book-gjjn 접두사 공연 656건. 정규화 제목(연결 작품 포함)과 단체 명칭이 같고 날짜 범위 사이 간격이 31일 이내인 서로 다른 제작의 공연 쌍을 검색. 연도/월 정밀도 날짜는 해당 기간 전체로 취급; 실제 날짜 동일성 아님. 69쌍 중 날짜 범위 겹침 54쌍, 날짜 표기 완전 일치 16쌍. 제목·단체명이 다른 이형 및 기존 ID에 메모로만 추가된 기록은 이 필터에서 누락 가능. 이름의 물음표 검사에서 0건이라고 해서 정확한 인명이라는 의미는 아니다. 동명이인 확인되지 않은 person_id를 임의 부여하지 않는다.

출처 리뷰 40개, 단서 관측 351건(open 347, registered 4); 단서 수는 공연 수와 동일하지 않다.

## 우선 판정

- 산국: thesis-y-t3-027-1 ↔ book-gjjn-y-6-1. 1981.12.16–20, Y극단, 황석영 작·김기찬 연출 일치. 동일 제작·일정 강하게 지지. 기존 ID 우선, 두 출처를 연결.
- 사윗감을 구합니다: mokpo-thesis-046 ↔ book-gjjn-p289-seon-11; 수전노: mokpo-thesis-081 ↔ book-gjjn-p290-seon-5; 보물섬: mokpo-thesis-088 ↔ book-gjjn-p290-seon-8. 동일 단체/월/제목, 세부 장소·크레딧은 기존 정본에 더 풍부함. 같은 회차일 가능성이 높아 기존 기록에 책 관측 추가, 물리적 ID 삭제는 하지 않음.
- 홍당무(1991.10): 마산 제3회 전국소극장연극제와 10.24 여수시민회관 축하 공연이 별도로 확인됨. 책 p.290의 월 단위 제23회를 특정 행사로 단정하지 않는다.
- 도시탈출: p.294, p.290 및 p.310 확대 재판독 결과 제목 도시탈출. 앞서 도시탈춤으로 잘못 전사한 부분 정정. 지역 경연과 전국 본선은 별도 일정으로 유지.
- 안개섬 등 지역/전국 경연: 지역 예선과 본선 및 정기공연을 구별. 연도만 같아도 같은 회차로 보지 않는다.
- 단체 동일명: theatre-yehu ↔ book-gjjn-fest-team-adf9-b2e8-20-c608-d6c4 (극단 예후); book-gjjn-guest-hyeonjang ↔ book-gjjn-fest-team-adf9-b2e8-20-d604-c7a5 (극단 현장; 지역 확인); school-gwangju-girls-historic ↔ book-gjjn-fest-team-ad11-c8fc-c5ec-ace0 (광주여고). 참조 이관 전에는 병합하지 않는다.
- 공연 manifest ID는 append-only 검사 대상. 기존 ID 삭제나 합산 제외를 위한 명시적 별칭/퇴역 정책 없이 삭제하지 않는다. 작품은 제목·작가가 일치하는 경우 우선 기존 작품 ID에 연결하되 판본이 불명확하면 보류.

## 공연 후보 전체 목록 (69쌍)

| 공연 A | 공연 B | 제목 | A 날짜 | B 날짜 | 범위 간격(일) |
|---|---|---|---|---|---:|
| thesis-y-t3-027-1 | book-gjjn-y-6-1 | 산국 | 1981-12-16 | 1981-12-16 | 0 |
| book-gjjn-national-2-adf9-b2e8-20-c608-d6c4-1 | book-gjjn-jnfest-early-2-1 | 만선 | 1984 | 1984 | 0 |
| book-gjjn-national-6-baa9-d3ec-adf9-d611-1 | book-gjjn-jnfest-6-city-1 | 도시탈출 | 1988 | 1988 | 0 |
| book-gjjn-national-7-baa9-d3ec-20-adf9-d611-1 | book-gjjn-jnfest-7-fog-1 | 안개섬 | 1989 | 1989 | 0 |
| book-gjjn-national-8-adf9-b2e8-20-ac70-c6b8-1 | book-gjjn-jnfest-8-nobody-1 | 어떤 사람도 사라지지 않는다 | 1990 | 1990 | 0 |
| mokpo-thesis-046-1 | book-gjjn-p289-seon-11-1 | 사윗감을 구합니다 | 1976-10 | 1976-10 | 0 |
| mokpo-thesis-071-1 | book-gjjn-jnfest-early-5-1 | 불모지 | 1985 | 1985 | 0 |
| mokpo-thesis-075-1 | book-gjjn-national-6-baa9-d3ec-adf9-d611-1 | 도시탈출 | 1988 | 1988 | 0 |
| mokpo-thesis-075-1 | book-gjjn-jnfest-6-city-1 | 도시탈출 | 1988 | 1988 | 0 |
| mokpo-thesis-076-1 | book-gjjn-national-7-baa9-d3ec-20-adf9-d611-1 | 안개섬 | 1989 | 1989 | 0 |
| mokpo-thesis-076-1 | book-gjjn-jnfest-7-fog-1 | 안개섬 | 1989 | 1989 | 0 |
| mokpo-thesis-081-1 | book-gjjn-p290-seon-5-1 | 수전노 | 1989-12 | 1989-12 | 0 |
| mokpo-thesis-088-1 | book-gjjn-p290-seon-8-1 | 보물섬 | 1991-05 | 1991-05 | 0 |
| thesis-body-seonchang-carrot-1991-1 | book-gjjn-p290-seon-9-1 | 홍당무 | 1991-10 | 1991-10 | 0 |
| mokpo-thesis-006-1 | book-gjjn-p301-f3-4-1 | 나는 살아야한다 / 나는 살아야 한다 | 1958 | 1958 | 0 |
| mokpo-thesis-072-1 | book-gjjn-jnfest-early-12-1 | 우리들끼리만의 한 번 / 우리들끼리만의 한번 | 1986 | 1986 | 0 |
| 1987-national-seonchang-sea-wind-1 | book-gjjn-jnfest-5-wind-1 | 갯바람 | 1987-06-03 | 1987 | 0 |
| book-gjjn-city-09-1 | book-gjjn-jnfest-early-3-1 | 황매천 | 1984-03 | 1984 | 0 |
| book-gjjn-city-14-1 | book-gjjn-jnfest-early-6-1 | 김덕령 장군 | 1985-03 | 1985 | 0 |
| book-gjjn-jnfest-10-picnic-1 | book-gjjn-p287-geo-17-1 | 30일간의 야유회 | 1992 | 1992-04-04 | 0 |
| book-gjjn-jnfest-10-seed-1 | book-gjjn-p288-yein-15-1 | 그래도 우리는 볍씨를 뿌린다 | 1992 | 1992-04 | 0 |
| book-gjjn-jnfest-10-white-1 | book-gjjn-p289-miam-9-1 | 백의 종군 | 1992 | 1992-04 | 0 |
| book-gjjn-jnfest-11-manseon-1 | book-gjjn-p289-miam-10-1 | 만선 | 1993 | 1993-04 | 0 |
| book-gjjn-jnfest-11-seed-1 | book-gjjn-p288-yein-18-1 | 그래도 우리는 볍씨를 뿌린다 | 1993 | 1993-05-29 | 0 |
| book-gjjn-jnfest-11-son-1 | book-gjjn-p287-geo-19-1 | 사람의 아들 | 1993 | 1993-05-28 | 0 |
| book-gjjn-jnfest-11-son-1 | book-gjjn-p287-geo-20-1 | 사람의 아들 | 1993 | 1993-06-09 | 0 |
| book-gjjn-jnfest-5-island-1 | book-gjjn-p287-geo-6-1 | 가막섬 | 1987 | 1987-04 | 0 |
| book-gjjn-jnfest-5-wind-1 | book-gjjn-p290-seon-1-1 | 갯바람 | 1987 | 1987-04-02 | 0 |
| book-gjjn-jnfest-6-city-1 | book-gjjn-p290-seon-2-1 | 도시탈출 | 1988 | 1988-04-02 | 0 |
| book-gjjn-jnfest-6-home-1 | book-gjjn-p287-geo-8-1 | 잃어버린 고향 | 1988 | 1988-04-01 | 0 |
| book-gjjn-jnfest-7-fog-1 | book-gjjn-p290-seon-4-1 | 안개섬 | 1989 | 1989-04-05 | 0 |
| book-gjjn-jnfest-9-play-1 | book-gjjn-p289-miam-8-1 | 소꼽질의 즐거움 | 1991 | 1991-04 | 0 |
| book-gjjn-jnfest-9-wandering-1 | book-gjjn-p287-geo-15-1 | 떠도는 땅 | 1991 | 1991-04-18 | 0 |
| book-gjjn-national-6-baa9-d3ec-adf9-d611-1 | book-gjjn-p290-seon-2-1 | 도시탈출 | 1988 | 1988-04-02 | 0 |
| book-gjjn-national-7-baa9-d3ec-20-adf9-d611-1 | book-gjjn-p290-seon-4-1 | 안개섬 | 1989 | 1989-04-05 | 0 |
| book-gjjn-p287-geo-4-1 | book-gjjn-jnfest-early-8-1 | 배비장전 | 1985-03-30 | 1985 | 0 |
| kimdoil-1983-reinforce-1 | book-gjjn-shinmyeong-03-1 | 단독강화 | 1983 | 1983-09 | 0 |
| mokpo-thesis-069-1 | book-gjjn-jnfest-early-5-1 | 불모지 | 1985-04-20 | 1985 | 0 |
| mokpo-thesis-070-1 | book-gjjn-jnfest-early-5-1 | 불모지 | 1985-05 | 1985 | 0 |
| mokpo-thesis-075-1 | book-gjjn-p290-seon-2-1 | 도시탈출 | 1988 | 1988-04-02 | 0 |
| mokpo-thesis-076-1 | book-gjjn-p290-seon-4-1 | 안개섬 | 1989 | 1989-04-05 | 0 |
| mokpo-thesis-090-1 | book-gjjn-p290-seon-9-1 | 홍당무 | 1991-10-24 | 1991-10 | 0 |
| mokpo-thesis-092-1 | book-gjjn-p290-seon-12-1 | 도시탈출 | 1992 | 1992-09 | 0 |
| mokpo-thesis-098-1 | book-gjjn-p290-seon-14-1 | 고도를 기다리며 | 1993 | 1993-12-16 | 0 |
| thesis-body-drama-studio-fire-1992-1 | book-gjjn-drama-64-1 | 불의 나라 | 1992 | 1992-11-28 | 0 |
| thesis-body-friday-salon-02-1 | book-gjjn-p306-f19-6-1 | 상황 F | 1974 | 1974-11 | 0 |
| thesis-body-friday-salon-03-1 | book-gjjn-p283-cnu-12-1 | 끝없는 아리아 | 1974 | 1974-06 | 0 |
| thesis-body-friday-salon-04-1 | book-gjjn-p306-f19-2-1 | 용감한 사형수 | 1974 | 1974-11 | 0 |
| thesis-body-seonchang-flower-national-1992-1 | book-gjjn-p290-seon-11-1 | 꽃며느리 | 1992 | 1992-05 | 0 |
| thesis-simin-116-r02-1 | book-gjjn-p291-simin-2-1 | 음악이 끝났을 때 | 1982-10-28 | 1982-10 | 0 |
| thesis-y-t3-003-1 | book-gjjn-p305-f16-3-1 | 출발 | 1971-11-05 | 1971-11 | 0 |
| book-gjjn-jnfest-8-nobody-1 | book-gjjn-p287-geo-13-1 | 어떤 사람도 사라지지 않는다 / 어떤사람도 사라지지 않는다 | 1990 | 1990-04-05 | 0 |
| book-gjjn-national-8-adf9-b2e8-20-ac70-c6b8-1 | book-gjjn-p287-geo-13-1 | 어떤 사람도 사라지지 않는다 / 어떤사람도 사라지지 않는다 | 1990 | 1990-04-05 | 0 |
| thesis-cheongchun-t5-015-1 | book-gjjn-gjfest-07-moonflower-1 | 달맞이 꽃 / 달맞이꽃 | 1993-06-03 | 1993 | 0 |
| book-gjjn-p287-geo-19-1 | book-gjjn-p287-geo-20-1 | 사람의 아들 | 1993-05-28 | 1993-06-09 | 12 |
| thesis-gjfest-06-03-1 | book-gjjn-y-10-1 | 그여자 이순례 / 그 여자 이순례 | 1992-03-30 | 1992-04-02 | 3 |
| book-gjjn-city-15-1 | book-gjjn-city-16-1 | 배비장전 | 1985-08 | 1985-09 | 1 |
| book-gjjn-jnfest-10-seed-1 | book-gjjn-jnfest-11-seed-1 | 그래도 우리는 볍씨를 뿌린다 | 1992 | 1993 | 1 |
| book-gjjn-jnfest-8-moon-1 | book-gjjn-jnfest-9-moon-1 | 달집 | 1990 | 1991 | 1 |
| book-gjjn-national-2-adf9-b2e8-20-c608-d6c4-1 | book-gjjn-p292-yehu-7-1 | 만선 | 1984 | 1983 | 1 |
| book-gjjn-p290-yehu-1-1 | book-gjjn-p292-yehu-3-1 | 탈의 소리 | 1979-12 | 1980 | 1 |
| book-gjjn-p292-yehu-7-1 | book-gjjn-jnfest-early-2-1 | 만선 | 1983 | 1984 | 1 |
| thesis-body-city-dasiragi-1987-1 | book-gjjn-city-24-1 | 다시라기 | 1987-04 | 1987-03 | 1 |
| thesis-body-seonchang-flower-1992-1 | book-gjjn-p290-seon-11-1 | 꽃며느리 | 1992-04 | 1992-05 | 1 |
| thesis-gjfest-03-04-1 | book-gjjn-drama-30-1 | 사람의 아들 | 1989 | 1988-12-23 | 9 |
| thesis-simin-116-r03-1 | book-gjjn-p291-simin-3-1 | 화가 이중섭 | 1982-11-08 | 1982-12 | 23 |
| mokpo-thesis-089-1 | book-gjjn-p290-seon-8-1 | 보물섬 | 1991-07 | 1991-05 | 31 |
| thesis-body-city-dasiragi-return-1 | book-gjjn-city-24-1 | 다시라기 | 1987-05 | 1987-03 | 31 |
| thesis-gjfest-06-04-1 | book-gjjn-p292-yehu-14-1 | 풍금소리 / 풍금 소리 | 1992 | 1993 | 1 |

## 작품 후보 전체 목록 (20그룹)

1. 유산 — 작가 미상: `2026-peace-heritage-work` (참조 제작: 2026-peace-heritage); `book-gjjn-fest-work-p304-f13-8` (참조 제작: book-gjjn-p304-f13-8)
2. 만선 — 작가 미상: `2026-jnfest-manseon-work` (참조 제작: 2026-jnfest-manseon, 2026-mung-manseon-regular, 2026-mung-manseon-busan); `book-gjjn-fest-work-national-2-adf9-b2e8-20-c608-d6c4` (참조 제작: book-gjjn-national-2-adf9-b2e8-20-c608-d6c4); `book-gjjn-work-jnfest-early-1` (참조 제작: book-gjjn-jnfest-early-2)
3. 국물 있사옵니다 — 이근삼: `suncheon-city-09-work` (참조 제작: suncheon-city-09); `book-gjjn-work-iwon-gukmul` (참조 제작: book-gjjn-iwon-05a)
4. 개미와 베짱이 — 작가 미상: `yb-theatre-22066-work` (참조 제작: yb-theatre-22066); `book-gjjn-puppet-work-16` (참조 제작: book-gjjn-puppet-15)
5. 금도끼 은도끼 — 작가 미상: `yb-theatre-33041-work` (참조 제작: yb-theatre-33041); `book-gjjn-puppet-work-07` (참조 제작: book-gjjn-puppet-06)
6. 백설공주 — 작가 미상: `yb-theatre-33213-work` (참조 제작: yb-theatre-33213); `book-gjjn-puppet-work-13` (참조 제작: book-gjjn-puppet-12)
7. 콩쥐팥쥐 — 작가 미상: `yb-theatre-48994-work` (참조 제작: yb-theatre-48994); `book-gjjn-puppet-work-12` (참조 제작: book-gjjn-puppet-11)
8. 칠산리 — 이강백: `2020-01-gj-joint-chilsanri-work` (참조 제작: 2020-01-gj-joint-chilsanri); `thesis-fest-work-chilsan` (참조 제작: thesis-gjfest-04-03); `book-gjjn-work-p282-lit-19` (참조 제작: book-gjjn-p282-lit-19)
9. 아리랑 — 작가 미상: `2012-national-arirang-work` (참조 제작: 2012-national-arirang); `book-gjjn-guest-work-5` (참조 제작: book-gjjn-shinmyeong-invite-05)
10. 보물섬 — 작가 미상: `thesis-pureun-work-treasure` (참조 제작: thesis-pureun-t4-016, mokpo-thesis-077, mokpo-thesis-084, mokpo-thesis-088, mokpo-thesis-089, mokpo-thesis-095); `book-gjjn-work-p290-seon-8` (참조 제작: book-gjjn-p290-seon-8)
11. 놀부전 — 작가 미상: `thesis-cheongchun-work-nolbu2` (참조 제작: thesis-cheongchun-t5-063, thesis-cheongchun-t5-065, thesis-cheongchun-t5-070, thesis-cheongchun-t5-071); `thesis-body-work-seonghwa-nolbu` (참조 제작: thesis-body-seonghwa-nolbu-2002); `book-gjjn-fest-work-p305-f15-1` (참조 제작: book-gjjn-p305-f15-1)
12. 홍당무 — 작가 미상: `thesis-t8-work-carrot` (참조 제작: thesis-teo-t8-013, thesis-body-seonchang-carrot-1991, mokpo-thesis-078, mokpo-thesis-090, book-gjjn-cosmos-7); `book-gjjn-work-p290-seon-9` (참조 제작: book-gjjn-p290-seon-9)
13. 수전노 — 작가 미상: `thesis-body-work-miser` (참조 제작: thesis-body-joint-miser-1998, mokpo-thesis-068, mokpo-thesis-081); `book-gjjn-work-p290-seon-5` (참조 제작: book-gjjn-p290-seon-5)
14. 우리들끼리만의 한 번 — 작가 미상: `mokpo-thesis-072-work` (참조 제작: mokpo-thesis-072); `book-gjjn-work-jnfest-early-11` (참조 제작: book-gjjn-jnfest-early-12)
15. 성난기계 — 작가 미상: `mokpo-thesis-149-work` (참조 제작: mokpo-thesis-149); `book-gjjn-work-p302-f9-1` (참조 제작: book-gjjn-p302-f9-1)
16. 여우와 포도 — 작가 미상: `kimdoil2015-1983-fox-mokpo-work` (참조 제작: kimdoil2015-1983-fox-mokpo); `book-gjjn-tobagi-work-11` (참조 제작: book-gjjn-tobagi-11)
17. 불감증 — 작가 미상: `kimdoil2015-followup-numb-work` (참조 제작: 검사 범위 내 없음); `book-gjjn-guest-work-10` (참조 제작: book-gjjn-shinmyeong-invite-10)
18. 홍도야 우지마라 — 작가 미상: `book-gj-history-64-04-work` (참조 제작: book-gj-history-64-04); `book-gjjn-work-p288-miam-1` (참조 제작: book-gjjn-p288-miam-1)
19. 어떤 사람도 사라지지 않는다 — 작가 미상: `book-gjjn-fest-work-national-8-adf9-b2e8-20-ac70-c6b8` (참조 제작: book-gjjn-national-8-adf9-b2e8-20-ac70-c6b8); `book-gjjn-work-book-gjjn-jnfest-8-nobody` (참조 제작: book-gjjn-jnfest-8-nobody)
20. 그래도 우리는 볍씨를 뿌린다 — 작가 미상: `book-gjjn-work-book-gjjn-jnfest-10-seed` (참조 제작: book-gjjn-jnfest-10-seed); `book-gjjn-work-book-gjjn-jnfest-11-seed` (참조 제작: book-gjjn-jnfest-11-seed)

## 후속 검수

1. 사진 원문과 기존 인용의 회차·일자·제목을 대조해 잘못 연결된 기존 공연 메모를 수정. 특히 289–290쪽 선창과 300–308쪽 표의 행 대응.
2. 날짜 미상 작품은 보존된 출처 리뷰에서 기존 공연과 대조, 날짜 확인 후 정본 등록. 이름만으로 동일인 확정 금지.
3. 공연 ID 중복 처리 정책(기존 안정 ID와 인용을 보존하며 조회·집계에 중복을 반영하지 않는 방법)을 마련한 뒤 동일 제작/회차만 정리. 이 문서의 모든 후보는 미판정 상태이며 위 우선 판정만 별도 근거가 확인됨.

# 광주·전남 공연예술 아카이브: 약력 역색인과 제작 관계망

[통합 아카이브](https://belorin.github.io/music-archive/) · [연극 연구실](https://belorin.github.io/music-archive/theatre/) · [다음 작업 메모](./gwangju-performance-archive-memo.md)

공연 프로그램북은 한 제작의 기록이면서 이전 제작을 탐색할 수 있는 색인이다. 배우 소개의 과거 작품명은 그 자체로 정확한 공연 날짜와 배역을 알려주지 않지만, 독특한 제목을 따라 기관 일정, 보도, 예매 자료, 전자 프로그램북을 발견할 수 있다. 발견한 과거 명부에는 원래 약력에 없던 인물이 포함되고, 그 인물들의 약력은 다시 새로운 공연을 가리킨다. 2026년 광주의 연극 프로그램북에서 출발해 2017년 공연까지 거슬러 올라간 실제 데이터 수집 사례는 이 순환을 보여 준다. 이는 [크레딧 출현 기록의 일반 설계](./credit-observation-archive.md)를 지역 공연예술에 적용한 것이다.

## 약력 역색인의 작동 원리

직접 관람한 최신 공연을 기준점으로 삼고, 배우별 약력에 등장하는 작품명을 역색인한다. 흔하지 않은 제목부터 공연 장소·제작단체·기간을 조사하고, 가능한 경우 해당 제작의 독립된 출연 명부와 배역표까지 찾는다. 작품과 제작, 개별 공연 회차를 분리해야 하는 이유는 같은 작품이 다른 극단에서, 또는 같은 극단에 의해 여러 번 공연될 수 있기 때문이다.

| 층 | 의미 |
| --- | --- |
| 작품 | 희곡·음악 등 반복 제작 가능한 원작 또는 레퍼토리 |
| 제작 | 특정 시기·제작 주체·연출·캐스트의 프로젝트 |
| 회차 | 날짜·시간·장소가 구체화된 개별 공연 일정 |
| 원본 명부 | 인쇄·공개된 이름·배역·직책의 출현 기록 |
| 약력 주장 | 특정 작품에 관여했다는 개인 소개상의 기록 |
| 연결·근거 | 약력과 특정 제작의 관계 가설, 대상 기록과 검토 상태 |

프로그램북 날짜는 약력이 지칭하는 과거 제작의 시간적 상한이다. 공연 시점이 약력 작성 시점보다 뒤라면 해당 약력의 출처가 될 수 없다. 명부에 같은 이름이 나타나는 일, 현실의 동일인이라는 판단, 실제 무대 출연은 서로 독립된 확인 과제다. 동일인 ID는 별도 근거가 없으면 비워 두며, 원본 기록을 바꾸지 않고 연결을 정정한다.

장부의 상태는 `matching_cast`(별도 공개 명부에 이름 일치), `candidate`(약력과 작품·지역 등의 연결 후보), `chronology_excludes_profile_match`(시간상 제외)로 나눈다. 후보는 정규 출연 명부나 실제 출연 통계에 넣지 않는다. 회차 수를 모르는 공연 기간도 임의의 여러 회차로 부풀리지 않는다.

## 네 차례 역추적의 실제 성과

2026년 11월 《햄릿》을 우선 출발점으로 삼고 《소녀들》과 2025년 《위선자 타르튀프》의 약력을 교차 대조했다. 국립극단의 《프랑크 앤 슈타인》은 지역 배우 풀과 성격이 달라 이번 탐색에서 제외했다. 시립극단의 2023년 《안녕, 프랑켄슈타인》은 별개의 제작이다.

| 단계 | 전체 일정 기록 | 전체 명부 파일 | 새 제작 | 새 명부 등장 기록 |
| --- | ---: | ---: | ---: | ---: |
| 시작 | 39 | 29 | — | — |
| 1차 | 53 | 33 | 5 | 25 |
| 2차 | 72 | 36 | 10 | 30 |
| 3차 | 93 | 39 | 6 | 22 |
| 4차 | 114 | 42 | 4 | 49 |

2026-11-29 기준 새 제작 25개, 일정 기록 75건, 출연 명부 등장 기록 126건이 증가했다. 전체 단체 21개, 작품 33개, 상세 제작 크레딧 파일 7개, 확정 인물 ID 0개다. 일정 기록에는 시각·전체 회차 수가 확인되지 않은 날짜도 있으므로 전부 확정 개최 회차로 세면 안 된다. 명부 수는 고유 인원 수가 아니다. 역추적 장부는 제작 25개와 기간 조사 후보 6개, 연결 91건을 보존한다.

| 조사 차수 | 최초 기록 날짜 | 제작·일정 출처 | 확보 상태 | 약력 연결 수 |
| --- | --- | --- | --- | ---: |
| 1 | 2026-07-25 | [오스카와 장미할머니](https://gjart.gwangju.go.kr/ko/cmd.do?opencode=p05074) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2026-07-oscar-cast.json) | 2 |
| 1 | 2026-07-24 | [올드맨](https://www.gjcf.or.kr/cf/cultureart/list/calendar/21577/view.do) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2026-07-oldman-cast.json) | 1 |
| 1 | 2025-11-20 | [보이체크-1942](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=9408&boper=view&opencode=p05074) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2025-11-woyzeck-cast.json) | 5 |
| 1 | 2025-11-13 | [올드맨](https://coldsurf.io/event/%EC%98%AC%EB%93%9C%EB%A7%A8-%EA%B4%91%EC%A3%BC-13th-nov-%EA%B3%B5%EC%97%B0%EC%9D%BC%EB%B2%88%EC%A7%80-%EA%B4%91%EC%A3%BC%EA%B4%91%EC%97%AD%EC%8B%9C-%ED%8B%B0%EC%BC%93) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2025-11-oldman-cast.json) | 4 |
| 1 | 2024-04-25 | [거대한 뿌리](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=7690&boper=view&opencode=p05074) | 후보만 | 4 |
| 2 | 2025-03-11 | [꽃며느리](https://m.artcnt.co.kr/detail/YynMGG/739383) | 후보만 | 1 |
| 2 | 2025-03-08 | [용을 잡는 사람들](https://m.artcnt.co.kr/detail/YynMGG/739383) | 후보만 | 1 |
| 2 | 2025-03-07 | [흑색소음](https://m.artcnt.co.kr/detail/YynMGG/739383) | 후보만 | 3 |
| 2 | 2025-03-05 | [죄와 벌](https://m.artcnt.co.kr/detail/YynMGG/739383) | 후보만 | 4 |
| 2 | 2024-10-03 | [오스카와 장미할머니](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=8134&boper=view&opencode=p05074) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2024-10-oscar-cast.json) | 2 |
| 2 | 2022-04-21 | [모든 군인은 불쌍하다](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=5637&boper=view&opencode=p0101) | 후보만 | 6 |
| 2 | 2022-03-19 | [순애의 순정이, 없다](https://www.newsis.com/view/NISX20220309_0001787381) | 후보만 | 2 |
| 2 | 2021-10-09 | [나는 고려인이다](https://www.acc.go.kr/main/performance.do?PID=0102&action=Read&bnkey=EM_0000004589) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2021-10-koryoin-cast.json) | 1 |
| 2 | 2018-12-06 | [나의 살던 고향](https://gjart.gwangju.go.kr/ko/cmd.do?opencode=p05074&seyear=2018) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2018-12-home-cast.json) | 5 |
| 2 | 2018-09-06 | [멍키열전](https://gjart.gwangju.go.kr/ko/cmd.do?opencode=p05074&seyear=2018) | 후보만 | 1 |
| 3 | 2025-12-09 | [시민군 윤상원-님을 위한 행진곡](https://www.mdilbo.com/detail/Sk5YK6/750815) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2025-12-citizen-yun-cast.json) | 1 |
| 3 | 2025-06-29 | [리보와 앤](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=9032&boper=view&opencode=p05074) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2025-06-ribo-cast.json) | 3 |
| 3 | 2023-11-24 | [섬 옆의 섬](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=7329&boper=view&opencode=p05074) | 후보만 | 2 |
| 3 | 2023-08-18 | [안녕, 프랑켄슈타인](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=6921&boper=view&opencode=p0101) | 후보만 | 3 |
| 3 | 2023-04-27 | [벚꽃동산](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=6574&boper=view&opencode=p05074) | 후보만 | 6 |
| 3 | 2022-07-17 | [시간 속 갈매기](https://www.acc.go.kr/main/performance.do?PID=0102&action=Read&bnkey=EM_0000005133) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2022-07-time-seagull-cast.json) | 1 |
| 4 | 2024-11-22 | [양림](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=8343&boper=view&opencode=p05074) | 후보만 | 1 |
| 4 | 2023-03-03 | [세자매](https://music.dsu.ac.kr/music/index.php?idx=646&mode=view&pCode=MN2000034&pg=4) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2023-03-three-sisters-cast.json) | 3 |
| 4 | 2022-09-22 | [한여름밤의 꿈](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=6050&boper=view&opencode=p0101) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2022-09-midsummer-cast.json) | 4 |
| 4 | 2017-04-14 | [맥베스 411](https://www.acc.go.kr/main/performance.do?PID=0102&action=Read&bnkey=EM_0000001299) | [공개 명부](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/rosters/2017-04-macbeth411-cast.json) | 2 |

공연 기간만 확보한 조사 후보:

| 작품·출처 | 기간 | 약력 후보 이름 |
| --- | --- | --- |
| [화평시장 CCTV](https://nuggets.kr/venues/%EC%98%88%EC%88%A0%EA%B7%B9%EC%9E%A5%20%ED%86%B5) | 2023-07-18~2023-07-22 | 박영국·한중곤 |
| [나의 살던 고향](https://gjart.gwangju.go.kr/ko/cmd.do?bnum=5109&boper=view&opencode=p0101) | 2021-11-25~2021-11-27 | 최진영·윤미란·이명덕·정일행 |
| [당신이 집을 비운 사이](https://www.accf.or.kr/main/product/detail/ko/128) | 2024-09-24~2024-10-20 | 이명덕·문창주 |
| [가정식 백반 맛있게 먹는 법](https://mobile.newsis.com/view/NISX20211020_0001620290) | 2021-11-25~2021-11-27 | 강현구 |
| [늙은 부부 이야기](https://mobile.newsis.com/view/NISX20211020_0001620290) | 2021-12-02~2021-12-04 | 한중곤 |
| [세자매](https://www.newsis.com/view/NISX20191112_0000827283) | 2019-11-21~2019-11-23 | 최진영·조홍일·김수옥·박영국·이종경·양선영·조유진 |

《거대한 뿌리》는 이영환·나종근·강현구·채윤정 약력에서 발견되었으며 김민성·정유정의 예매정보 재제공 개인 페이지도 추가 탐색 단서다. 직접 명부를 찾기 전까지는 후보로만 남는다. 2024년 《오스카와 장미할머니》 순회 일정은 4차에서 10월 5·7·8일을 보충했지만 기존 명부를 다른 회차에 자동 복제하지 않았다. 각 제작의 구체적 날짜·회차·명부·출처 및 불확실성은 [정본 catalog.json](https://github.com/belorin/belorin.github.io/blob/main/music-archive/data/catalog.json)과 명부 파일에 있다. 위 표는 2026-11-29 시점의 탐색 지도이며 정본의 대체물이 아니다.

## 반복 제작과 인력 이동의 사례

《올드맨》은 2025년 11월 연극문화공동체 DIC의 명부에 한중곤·이승희·윤희철·박영국·이솔, 2026년 7월 희망문화컴퍼니의 명부에 한중곤·윤희철·정은희·박지연이 등장한다. 한중곤과 윤희철이 두 명부에 공통으로 나타나지만 제작과 캐스팅은 다르다. 2026년 5월 《소녀들》 약력의 《올드맨》은 같은 해 7월 제작보다 앞선 기록이다.

시립극단 《오스카와 장미할머니》의 2024년 명부에는 양선아·윤미란·김여름·정일행·정수린, 2026년 명부에는 양선아·윤미란·김여름·정일행·조아라가 기재되어 있다. 재공연에서 다섯 이름 중 네 이름이 공통이다. 《보이체크-1942》는 공식 홍보영상의 11명 명부로 복원되었고, 이명덕·최이노·김수옥·정일행의 후대 약력과 연결된다. 《리보와 앤》의 공식 배역표는 오창선(리보), 박설하(앤), 조아라(유도현 외), 정은지(박사 외), 김민성(사서 외)의 공동 작업을 기록한다.

2021년 ACC 《나는 고려인이다》의 일반 출연 20명에는 이승학·정은지·주현지·오창선 등 후대 명부의 이름이 나타난다. 특별출연 4개 항목은 별도로 기록했다. 반복 제작된 작품이므로 개별 약력이 어느 제작을 지칭하는지 별도 확인이 필요하다. 2022년 동신대학교 《시간 속 갈매기》에서는 강병욱이 쏘린 역으로 기재되어 있어 2026년 《햄릿》에 이르는 초기 경력의 관측점을 얻었다. 2017년 ACC 공동제작 《맥베스 411》과 2026년 《햄릿》에서 한중곤·박영국의 이름이 공통으로 나타나며, 조유진은 2025년 《위선자 타르튀프》에도 등장한다. 9년여의 간격은 관측 기간이지 연속 고용의 증명은 아니다.

## 프로그램북의 자기증식과 자료 확보율

2022년 제19회 《한여름밤의 꿈》의 [공식 전자 프로그램북](https://gjart.gwangju.go.kr/srv/download?M_FILENUM=18730&M_PACODE=gjartconcert&M_PANUM=6050&M_SYSCODE=gjart&p_oper=files)에서 배우 19명, 약력상 작품 이력 75건, 제작 크레딧 33건 및 조직 명부 7건을 추가했다. PDF 텍스트 전사 자료이며 페이지 이미지 대조는 시간 초과로 실패했으므로 재검수 대기 상태다. 9월 15~17일 취소 기록, 9월 22~24일 및 9월 30일~10월 4일 야외 일정과 기상에 따른 취소 가능성도 별도로 보존했다. 이 책자에서 더 오래된 작품을 다시 찾아갈 수 있다.

2025년 광주연극제에서 《흑색소음》, 《용을 잡는 사람들》, 《꽃며느리》, 《죄와 벌》의 제작·일정을 찾았으나 명부는 미확보다. 2018년 《나의 살던 고향》은 보도상 선발 배우 22명 중 5명의 실명만 확보한 부분 명부다. 2019년 시립극단 《세자매》와 2023년 광주연극제 《세자매》는 별개로 다룬다. 자료의 공백은 실제 활동의 부재와 다르다. 일정만 확보한 제작, 부분 명부, 전체 명부, 제작진·약력까지 확보한 제작을 구별하면 다음 조사 대상을 선정할 수 있다.

## 국내외 선행 아카이브와 연구의 위치

공연·인물 관계망 구축 자체는 새로운 발명이 아니다. 국내 [KOPIS](https://www.kopis.or.kr/)는 일정·출연진·제작진·매출·관객 정보를 다루며 [Open API](https://www.kopis.or.kr/por/cs/openapi/openApiList.do)를 제공한다. [DA-Arts](https://www.daarts.or.kr/)는 프로그램북·사진·영상·크레딧, [국립극단 디지털 아카이브](https://archive.ntck.or.kr/)는 공연·인물·작품·기록물의 연계, [남산예술센터](https://nsac.or.kr/)와 [국립극장 별별스테이지](https://archive.ntok.go.kr/)는 기관별 공연 이력과 창작진 자료의 비교 대상이다.

지역에서는 [광주문화예술인문스토리플랫폼](https://dh.aks.ac.kr/~gwangju/wiki/index.php/광주_문화예술_인문스토리_플랫폼)의 시맨틱 데이터와 광주연극협회의 2026년 광주연극저널 창간, 박규상의 2009년 《광주연극사》가 관련 자료다. 저널·연간 기록집과 구조화된 공연 참여 DB는 서로 보완할 수 있다. 해외 [AusStage](https://ausstage.edu.au/)는 호주 공연·인물·장소·단체의 대규모 연계 사례이며, 2016년 연구 《Data Models for Theatre Research—People, Places and Performance》는 12개 공연예술 DB 비교의 탐색 단서다. 선행 사례의 세부 기능·최신 통계는 외부 원문 재확인 전이며, 광주에 동일한 비공개 DB가 없다고 단언할 수 없다.

지역 연구의 구체적 목표는 공연 일정에 더해 배역·직능별 제작진·협력업체·기관 명부·고용 형태 표기·약력 근거를 통합하고, 공공 예술단과 민간 극단 사이의 공동 작업을 관측하는 것이다. KOPIS 등에서 기초 일정을 대량 확보하고 프로그램북에서만 얻을 수 있는 고밀도 정보를 결합하는 방향이 유력하다.

## 장르별 연구와 공통 데이터

클래식은 [광주시향의 시즌 명부](./gwangju-symphony-roster.md)처럼 지속되는 조직의 구성 변화, 직급·객원·입단·퇴임 및 레퍼토리 반복이 주요 관측 대상이다. 연극은 작품별 객원 캐스팅과 제작진의 재결합, 특수한 작품명을 통한 역추적, 민간·공공 제작 간 이동이 더 직접적인 질문이다. 발레는 배역별 캐스팅 및 상임·비상임 명부의 관계를 함께 봐야 한다. 이는 연구 설계상 비교이며 모든 클래식 단체나 극단이 같은 운영 방식을 갖는다는 일반화는 아니다.

한 아카이브 안에 장르별 연구실을 두고 데이터와 인물 식별 체계는 공유한다. 연극·무용·오페라·음악을 가로지르는 음악감독·연출가·무대디자이너를 추적하려면 장르별 DB를 완전히 분리하지 않는 편이 유리하다. 연극의 연도별 활동 수명, 공동 작업 집단, 연출가별 캐스팅, 배역 변화, 민간과 공공의 순환, 제작 직능 밀도 및 제도 변화 전후의 관측이 장기 연구 질문이다. [광주시립극단의 제도사](./gwangju-city-theatre-institutional-history.md)와 연결된다.

## 수집에서 분석으로

제작 명부의 반복 결합을 계량화하는 [시간적 다층 연결망 연구](./gwangju-theatre-social-network-analysis.md)는 이 아카이브의 파생 분석을 별도로 기록한다. 연차 백서와 축제 폐막 보도는 [민간 극단의 경제적 생태계와 공연 수용사](./gwangju-small-theatre-ecology.md)로 연결된다. 공연 일정·명부를 중복 전사하지 않고 고정 DB 커밋과 분석 ID로 계산의 입력·방법·결과·검증 상태를 보존한다. 배우만이 아니라 제작진 및 공식 직책도 독립된 연결층으로 관측하는 것이 다음 단계다.

## 구현과 검증

2026-11-29 [정비 PR #63](https://github.com/belorin/belorin.github.io/pull/63)을 병합했다. 기존 GitHub Pages 주소와 JSON ID는 유지했다. `reverse-index.mjs`는 장부를 읽고 약력 원문·인명·대상 명부·시간 관계를 검사한다. `export_sqlite.py`는 선택 필드 누락 오류를 수정하고 `profile_work`, `reverse_entry`, `reverse_link`, `production_summary`를 제공한다. `theatre/`는 제작 연보와 역추적 장부 검색 화면이며 별도 DB가 아니다. `validate.mjs`, 기존 동일인 테스트, 신규 역추적 테스트, 연극 화면 문법 검사, SQLite 전체 생성은 [GitHub Actions](https://github.com/belorin/belorin.github.io/actions/runs/46159737957)에서 성공했다. 역사적 사실 전체를 검증한 것은 아니다. 브라우저 실제 배포·렌더링 확인은 남아 있다.

장기 구조는 작품·제작·회차·인물·참여·출처를 분리하고, 여러 출처가 하나의 참여 가설에 연결되게 한다. 수집 → 정규화 → 중복 후보 탐색 → AI 조사와 검수 → 자동 검증·등록 → 검색 및 분석용 파생 자료 생성의 순환을 지향한다. 현재 규모에서 JSON 정본과 SQLite 분석 복사본으로 충분하며 PostgreSQL·Neo4j·별도 서버는 도입하지 않는다. 독립 제작 객체, 안정적인 출처·근거 ID, API 수집기, 장르별 분석은 실제 필요에 따라 단계적으로 구현한다.

## 초기 조사·개발 계획의 기록

2026-11-29 당시의 계획은 최신 시립극단·ACC 프로그램북과 2025년 광주연극제 명부 확보, 2022년 한여름밤의 꿈 전사 재검수 및 약력 역탐색, 초기 정기공연과 1982~1988년 명부 복원이었다. 개발 과제는 수용사와 재현 가능한 관계망 분석, 연구실 검색 및 자료 확보율 표시, KOPIS API 수집기, 독립 제작 객체와 안정적 근거 ID, 장르별 분석 및 JSON·SQLite 검증이었다. 이는 당시 계획의 기록이며 현재 미결 상태나 상시 우선순위가 아니다. 세부 항목은 [정리 전 작업 메모의 다음 역추적·다음 개발 절](https://github.com/belorin/belorin.github.io/blob/a52a27a2a01a5f8a6bd7debd61062bdaeb3edbaa/wiki/gwangju-performance-archive-memo.md#다음-역추적)을 참조하고, 현재 작업은 [활성 작업 메모](./gwangju-performance-archive-memo.md)와 DB를 기준으로 한다.

## 자료 범위

기존 공개 저장소의 JSON과 코드, 네 차례 수집 결과 및 정비 기록을 종합했다. 출처 링크는 당시 등록된 경로로, 이번 집필에서는 새 외부 조사를 하지 않았다. 직접 명부가 없는 후보·예정 공연·PDF 판독 대기·동명이인 여부를 기존 상태대로 보존한다.

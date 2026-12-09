# 세계 데이터센터의 연산 지리: GW·냉각·감가상각·투자 파이프라인

> 자동 생성 문서 카드. 직접 수정하지 않는다. 판단은 반드시 아래 원고의 해당 절 본문을 읽고 한다.

- id: `data-center-world-capacity` · 분류: AI와 사회 · 공개 · 원고: [wiki/data-center-world-capacity.md](../../../wiki/data-center-world-capacity.md) · 9,190자 · 절 15개
- 별칭: 세계 데이터센터 GW, 데이터센터 세계 비중, 데이터센터 액랭 공랭, 데이터센터 감가상각
- 요약: 2025~2030년 지역별 GW·건설 파이프라인, 공실률의 모수, 공랭·액랭의 시설별 보급, 물리적 수명과 미국·중국·걸프·APAC 기업 생태계를 구분한다.
- 태그: 데이터센터, GW, 액체냉각, 전력, GPU 감가상각, 하이퍼스케일, 클라우드
- 수정일: 2026-12-10 · 실제 증보일: 2026-11-03 · 검토: needs_review
- 관련 문서: `ai-compute-scaling-inference`, `ai-cloud-ownership-rent`, `korea-data-center-local-economy`, `physical-cloud-reading-guide`, `owner-aligned-automated-power`, `space-data-center-thermal-economics`, `world-electricity-capacity-generation-consumption`, `x-auto-translation-serving-cost`, `data-center-grid-contracts-autumn-2026`, `ai-hidden-labor-feeding-machine-2026`

## 절 목차

들여쓰기가 소제목 경로(상위 절 아래의 하위 절)다. `L시작–끝`은 원고 파일에서 그 절 고유 부분(하위 절 제외)의 줄 범위, 글자 수는 그 본문 분량, 8자리 해시는 그 줄들의 내용 지문으로 원고가 바뀌면 달라진다. 첫 문장은 위치 확인용이며 절의 내용을 대표하지 않는다.

- (도입부) · L2–5 · 410자 · `8f39686d` — 클라우드는 지도를 지우는 서비스처럼 보이지만, 실제로는 전기를 공급받는 특정 장소, 송전선과 냉각수, 서버와 네트워크, 노동과 자본 계약 위에 놓인다.
- 먼저 세 개의 세계 규모를 구별한다 · L7–24 · 1,712자 · `8c86d302` — 시설 개수, 운영 중 용량(GW), 발표 또는 건설 중 용량(GW)은 별개의 통계다.
- 공실률은 ‘빈 건물’이 아니라 임대 가능한 전력 용량에 가깝다 · L26–30 · 388자 · `cac4e2ac` — 데이터센터 공실률은 코로케이션·상업형 임대시장에서 계약할 수 있는 시설 전력·냉각·랙 용량의 비중에 가깝다.
- 세계의 다섯 지형: 기존 집적과 신규 투자 흐름 · L32–32 · 0자 · `52b52d46`
  - 미국: 최첨단 학습과 본격적인 전력 캠퍼스 · L34–38 · 544자 · `e43b2e40` — 미국에는 AWS·Microsoft·Google·Meta·Oracle·OpenAI·xAI 같은 수요·소유 주체와 이를 위한 QTS·Vantage·Crusoe·Blu…
  - 중국: 국가·통신·빅테크가 결합한 동수서산 연산망 · L40–44 · 304자 · `adcb204c` — 중국의 ‘동수서산’은 동부 도시권의 데이터·수요와 서부의 전력·냉각 자원을 연결하려는 국가적 전략으로 설명되었다.
  - 유럽: 성숙한 금융·공공 클라우드와 전력·허가의 제약 · L46–50 · 281자 · `0053ae03` — 프랑크푸르트·런던·암스테르담·파리·더블린(FLAP-D), 밀라노 등은 금융·공공·기업 클라우드와 통신 연계의 중심이다.
  - 걸프: 에너지와 국부자본을 연산설비로 전환 · L52–56 · 330자 · `d47a23b1` — UAE의 G42·Khazna·Microsoft·MGX, 사우디의 HUMAIN·국부펀드·Nvidia 같은 연결이 거론된다.
  - 아시아태평양: 일본·한국·중국의 기존 축과 인도·조호르의 확장 · L58–64 · 492자 · `6a6402ba` — Cushman & Wakefield가 제시한 APAC 2025년 말 조사범위는 13.763GW 운영, 3.677GW 건설 중, 15.694GW 계획이다.
- 학습은 집중되고 추론은 분산되는가 · L66–72 · 571자 · `54a4f3e7` — AI 훈련은 거대한 GPU 집합이 빠른 내부 네트워크로 연결될수록 효율적일 수 있어 전력·냉각·설치 규모가 큰 클러스터를 선호한다.
- 무엇이 오래가고 무엇이 빨리 늙는가 · L74–90 · 886자 · `be04fe6c` — 데이터센터를 ‘거대한 PC’로 보는 비유는 절반만 맞다.
- 공랭·액랭은 정확히 무엇의 비율인가 · L92–105 · 913자 · `79729ae9` — Uptime 2025 조사에 따르면 운영자의 시설에서 가장 흔한 랙 전력밀도는 1~9kW/랙 구간이 응답의 약 74%, 20kW 미만은 약 93%였다.
- 투자자를 따라가면 누구를 만나는가 · L107–120 · 819자 · `e04374b9` — AI 모델 회사가 전력선을 직접 놓는 것은 아니다.
- 어디에 투자지가 생기고 어디에서 폐품이 생기는가 · L122–128 · 587자 · `36bb8b2d` — 투자 관점에서 세 부류를 구별할 수 있다.
- 근거 범위와 남는 질문 · L130–132 · 304자 · `7cbbead1` — 이 글의 GW·공실률·시설 수와 PUE·냉각 비율은 대화에서 인용된 JLL, Cushman & Wakefield, Synergy Research, IEA, Upt…
- 2026년 가을 후속 조사 · L134–136 · 160자 · `8b36bd88` — 2026년 가을 전력망·계약 후속 조사는 IEA의 10월 보고서와 ERCOT·FERC 절차를 대조해 접속 대기열, 비상 감축과 취소 비용을 다룬다.

## 장부에 기록된 반영 지식

- **먼저 세 개의 세계 규모를 구별한다**
  - 세계 데이터센터 시설수 GW 전력소비 분모 · `ing-20261030-ai-ceiling-automation-datacenters`
  - 국가 전력 GW와 데이터센터 전력 GW의 비교 분모 구별 · `ing-20261102-world-electricity-capacity`
- **공실률은 ‘빈 건물’이 아니라 임대 가능한 전력 용량에 가깝다**
  - 데이터센터 공실률의 임대전력 용량 의미 · `ing-20261030-ai-ceiling-automation-datacenters`
- **세계의 다섯 지형: 기존 집적과 신규 투자 흐름**
  - 미주 APAC EMEA 용량과 계획의 세계 지리 · `ing-20261030-ai-ceiling-automation-datacenters`
- **학습은 집중되고 추론은 분산되는가**
  - 학습 집중 추론 분산 주권 데이터의 조건 · `ing-20261030-ai-ceiling-automation-datacenters`
- **무엇이 오래가고 무엇이 빨리 늙는가**
  - 전력 부지 냉각 GPU의 다른 감가상각 수명 · `ing-20261030-ai-ceiling-automation-datacenters`
- **공랭·액랭은 정확히 무엇의 비율인가**
  - 랙 밀도 공랭 액랭 도입률의 비동일성 · `ing-20261030-ai-ceiling-automation-datacenters`
- **투자자를 따라가면 누구를 만나는가**
  - 모델 클라우드 시설 칩 전력 업체의 연결망 · `ing-20261030-ai-ceiling-automation-datacenters`
- **어디에 투자지가 생기고 어디에서 폐품이 생기는가**
  - 신축 리트로핏 AI 캠퍼스의 상이한 투자위험 · `ing-20261030-ai-ceiling-automation-datacenters`

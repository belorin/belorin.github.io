# 취향수리학 그림 실험실

기존 위키와 접근 가능한 대화에서 수학적으로 확인 가능한 예제를 재구성한 SVG와 독립 HTML이다. 이전 채팅의 시각화 원본 전체를 회수한 것은 아니다. 그림의 색이나 위치는 예시이고, 관측 자료가 아니다.

- observation.svg: 0~3개의 독립 이진 관측과 8개 상태의 분할. 반복 관측은 HTML에서 실험.
- parity.svg: 정수에 ±2를 가하는 경험과 홀짝 불변량.
- branching.svg: S에서 A/B로 갈라진 흡수 상태. 모든 불변량 동일, 비교차.
- history.svg: 기존 A/B 전이와 비가환성. HTML에서 순서를 직접 실행.
- dimension.svg: 같은 공간 안의 이동과 독립 좌표 추가의 차이(개념도).
- saddle.svg: R(u,v)=(u,v,uv)의 계산된 곡면 격자. HTML에서 좌표와 곡률을 계산.

정적 SVG는 본문과 함께 읽고, 조작형은 링크로 실행한다. 그림에는 설명과 전제 및 텍스트 대안을 남기고 임의의 HTML이나 외부 스크립트를 위키 본문에 직접 삽입하지 않는다.

## 2026-11-15 대화의 추가 복원

- memory-depth.svg: 기록의 깊이. 현재의 반응은 같지만 기록 변수 m이 다른 두 상태. 현재 반응으로는 그 차이를 구별하지 못한다.
- observation-horizon.svg: 관측 지평과 취향의 기하학. 현재 q만 볼 때 겹치는 두 상태를, 미래 반응 q+m을 추가하면 구별할 수 있다.
- three-changes.svg: 취향 공간의 세 가지 변화. 값의 이동·관계의 재구성·차원의 발생은 다른 사건이다. 설명용 개념도.
- first-studio.svg: 취향 계산기 — 첫 번째 화실. STUDY 001의 절차적 그래픽과 초기 변형·갈라내기·간직하기 구상을 재구성했다. 버튼처럼 보이는 표시는 당시 구상의 레이블이며 조작 기능은 없다.
- generation-history.svg: 생성의 역사. 작품이 여러 계열과 분기로 이어지는 생성의 이력. 취향 상태전이의 그래프와는 구별한다.
- layers.svg: 객체의 중층구조. 요소·관계적 조직·총체적 형상이 겹치는 분석 지도. 층의 수가 고정된다는 주장이 아니다.

앞의 다섯 그림은 이전 대화의 제목·도식 구조를 확인하여 재작성했고, layers.svg는 중층구조에 대한 이전 논의를 바탕으로 새로 구성했다. SVG 원본 파일 또는 원본 코드를 그대로 회수한 것으로 간주하지 않는다. 예전 대화의 초기 공간 배치(12개 완성품), 취향 계산기 UI 이미지 등의 정확한 원본은 이 배치에 포함하지 않았다. 기존에 보존된 실험 HTML은 taste-lab 및 파생 실험 원본을 참조한다.

## 2026-12-17 근본 미해결 문제 도식

설명에 사용한 채팅 내 SVG 구조를 정적 SVG로 재구성했다. 화면 캡처나 새 일러스트가 아니며, 웹 독립 표시를 위한 색상·여백·레이블 보정만 했다. 실제 관측 자료나 모든 후보의 존재 증명이 아니다.

- [fundamental-reachability-worlds.svg](fundamental-reachability-worlds.svg): 완전 도달·분리·비가역·조건부 세계
- [fundamental-reachability-regions.svg](fundamental-reachability-regions.svg): 두 취향체의 도달 영역
- [fundamental-computation-reachability.svg](fundamental-computation-reachability.svg): 계산과 도달의 2비트 후보
- [fundamental-computation-control.svg](fundamental-computation-control.svg): 계산과 제어의 2비트 후보
- [fundamental-voluntary-control.svg](fundamental-voluntary-control.svg): 자발적 변화와 외부 제어
- [fundamental-control-domains.svg](fundamental-control-domains.svg): 제어 대상의 여섯 분류
- [fundamental-world-cube.svg](fundamental-world-cube.svg): 세 문제의 3비트 큐브

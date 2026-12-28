# Steam의 로컬 AI 컴패니언 지형: 무구독·오프라인을 내세운 제품들과 리뷰 (2026년 12월)

2026년 Steam에는 "내 PC에서 돌아가는 AI 친구"를 내세운 제품이 빠르게 늘었다. 거의 모두 구독 없음, 계정 없음, 인터넷 없음, 기억하는 캐릭터를 약속한다. 이 글은 [ONE](./one-ps5-local-ai-personality-game.md) 기획의 경쟁 지형을 확인하려고 2026년 12월 5~6일에 Steam 상점 페이지와 공개 리뷰를 조사한 결과다. 리뷰 수와 평가는 조사 시점의 값이며 빠르게 바뀐다.

## 반응이 큰 제품: AI가 주인공이 아닌 경우가 많다

리뷰 수가 많은 제품일수록 AI 대화 그 자체보다 다른 매력으로 팔렸다.

- **MateEngine.** VRM 3D 캐릭터를 데스크톱에 띄우는 가벼운 오픈소스 앱으로, 리뷰 937개에 "압도적으로 긍정적"이다. 채팅 기능은 있지만 스스로 "단순한 메시지만 하는 작은 로컬 AI"라고 밝힌다. 인기의 중심은 캐릭터 표현과 적은 자원 사용이다.
- **Your Friend's Mom.** 내장 로컬 LLM이 실행할 때마다 내 Steam 친구 한 명을 골라 그 친구의 엄마 역할을 하는 데스크톱 컴패니언이다. 리뷰 221개에 "대체로 긍정적"이며, 밈에 가까운 콘셉트가 확산을 이끌었다.
- **AI Desktop Pet.** Live2D 데스크톱 펫, 로컬 '주점(tavern)'식 롤플레이, 비주얼노벨 모드를 합쳤다. 내장 로컬 LLM, 음성 대화와 음성 복제, 캐릭터 카드 호환, 창작마당을 지원하며 리뷰 115개 중 73%가 긍정적이다.

## 나머지 다수: 리뷰 수십 개, 복합적 평가

| 제품 | 출시 | 로컬 AI 구성과 요구 사양 | 평가(조사 시점) |
| --- | --- | --- | --- |
| CielChan | 2026-04-10 | 로컬 모델·음성 동봉, 설치 후 오프라인 핵심 기능 | 리뷰 26개, 긍정 65% |
| Desktop Companion | 2026-10-15 | 모델 동봉, 화면 인식·웹 검색, VRAM 10GB 이상(권장 12GB) | 리뷰 22개, 긍정 68% |
| AI Society | 2026-03-20 | Ollama 동봉, Llama 3.2 1B~3.1 8B, 최소 VRAM 4GB | 리뷰 29개, 긍정 62% |
| Rin: Always By Your Side | 2026-11-21 | Qwen3-4B 동봉, 엔비디아 CUDA 필요, 권장 RTX 5070 | 사용자 리뷰 없음 |
| Beyond Voice | 2026-02-08 | 1인 개발, 완전 로컬, VRAM 16GB 이상 엔비디아 필요 | 리뷰 3개 |
| She Remembers You(데모) | 2026-07-15 | llama.cpp와 Qwen3.5-2B 동봉, 모델 약 1.5GB, RAM 4GB부터 | 리뷰 2개 |
| Simulation Simulator | 2026-06-15 | Llama 3.1 기반, 최소 6GB·권장 12GB GPU | 리뷰 1개 |
| PrivaEmanator, Local Spirit 등 | 2026 | 오프라인 컴패니언을 표방 | 리뷰 없음 |

가격대는 Simulation Simulator 1.99달러, Beyond Voice 4.99달러, Rin과 AI Society 9.99달러다.

## 리뷰에서 반복되는 불만

표본은 작지만 방향은 분명하다.

- **VRAM 과다.** 16GB 그래픽카드를 거의 다 채운다는 불만이 있었다.
- **얕은 기본 모델.** 내장된 Qwen3.5가 얕고 디스크만 크게 차지하므로, 다른 로컬 모델이나 외부 API를 쓰는 편이 낫다는 평가가 나왔다.
- **설정의 기술 장벽.** 음성 복제와 캐릭터 커스터마이징에 높은 기술 수준이 필요하다는 지적이 있었다.
- **다른 프로그램과의 충돌.** 데스크톱에 떠 있는 창이 포커스를 가져가 게임의 마우스 고정을 깨뜨린다는 버그 보고가 있었다.
- **짧은 체류.** AI Desktop Pet 리뷰 표본의 플레이 시간 중간값은 약 5시간이었다.

## 지형이 말해 주는 것

여기서부터는 편집상의 해석이다.

**수요는 실재하지만 작다.** 로컬 AI 자체를 앞세운 제품은 리뷰가 많아야 100~200개 수준이다. 큰 반응은 캐릭터 표현(MateEngine)이나 웃기는 콘셉트(Your Friend's Mom)에서 나왔다. "모두가 자기 LLM을 소유하고 싶어 한다"는 가설은 Steam 데이터에서 아직 약하게만 확인된다.

**모두 '도구' 쪽으로 간다.** 모델 교체, GGUF 불러오기, 캐릭터 카드, 기억의 열람·수정·삭제가 표준 기능이다. 예컨대 Rin은 이용자가 설정에서 기억을 보고 고치고 지울 수 있다. 이용자가 모든 것을 통제하는 구조이며, 복제할 수 없고 고칠 수 없는 하나의 생애를 내세우는 ONE과 정반대 철학이다.

**유한성은 건드렸다가 물러선다.** AI Society는 캐릭터가 영구히 죽게 만들고 마을 묘지에 기억되게 했지만, 부활 토큰으로 되살릴 수 있게 했다. Simulation Simulator는 다섯 엔딩을 모두 본 뒤에야 지난 대화와 종료를 기억하는 숨은 모드를 연다.

**사양 경쟁은 위로 몰린다.** VRAM 10~16GB를 요구하는 제품이 늘면서, 낮은 사양에서 같은 경험을 보장하는 쪽은 비어 있다. 반대로 2B급 동봉 모델에는 "얕다"는 불만이 따라붙으므로, 낮은 사양을 택하면 품질을 모델 크기가 아니라 설계로 메워야 한다.

결론적으로 "로컬·무구독·기억하는 AI 친구"라는 범주는 이미 붐비고 시장도 작다. 비어 있는 자리는 경쟁자들이 피한 쪽, 곧 고칠 수 없고 복제할 수 없고 되살릴 수 없는 하나의 생애다. 그 자리가 아무도 원하지 않아서 비어 있는지, 아무도 감히 하지 않아서 비어 있는지는 아직 검증되지 않았다.

## 출처와 한계

각 제품의 Steam 상점 페이지와 Steam 공개 리뷰 API에서 조사 시점의 정보를 읽었다. 리뷰 내용은 표본이 작아(제품당 수 건) 경향 이상으로 해석하지 않는다. 상점 페이지마다 조사 시각이 달라 리뷰 수가 페이지 간에 다르게 보인 경우가 있었고(AI Desktop Pet은 46개와 115개가 모두 관측됨), 여기서는 가장 최근 값을 썼다. 판매량은 공개되지 않는다.

조사한 상점 페이지: [MateEngine](https://store.steampowered.com/app/3625270/), [Your Friend's Mom](https://store.steampowered.com/app/4397180/), [AI Desktop Pet](https://store.steampowered.com/app/4227700/), [CielChan](https://store.steampowered.com/app/4529510/), [Desktop Companion](https://store.steampowered.com/app/4864680/), [AI Society](https://store.steampowered.com/app/4468180/), [Rin: Always By Your Side](https://store.steampowered.com/app/5458370/), [Beyond Voice](https://store.steampowered.com/app/4317250/), [She Remembers You 데모](https://store.steampowered.com/app/4875080/), [Simulation Simulator](https://store.steampowered.com/app/4594070/), [PrivaEmanator](https://store.steampowered.com/app/4675980/), [Local Spirit](https://store.steampowered.com/app/4915710/).

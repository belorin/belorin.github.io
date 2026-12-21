# 다음엔 어디로? 사용자 선호의 동적 모형

**비공식 한국어 번역** · Francesco Sanna Passino, Lucas Maystre, Dmitrii Moor, Ashton Anderson, Mounia Lalmas (2021). *Where To Next? A Dynamic Model of User Preferences*. The Web Conference 2021 (WWW ’21), 2021년 4월 19–23일, 슬로베니아 류블랴나. ACM, 3210–3220쪽. [DOI와 출판 정보](https://doi.org/10.1145/3442381.3450028) · [저자 공개 원문 PDF](https://fraspass.github.io/files/papers/SannaPassino_WhereToNext.pdf).

© 2021 IW3C2. 원문은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)으로 배포되었다. 이 페이지는 한국어 번역이며, 그림은 원문의 도판을 발췌해 싣고 표와 수식은 웹에서 읽을 수 있게 다시 조판했다. 서지 검색을 위해 참고문헌과 그림 안의 장르명은 원문 표기를 유지했다.

저자 소속: Francesco Sanna Passino(Imperial College London), Lucas Maystre·Dmitrii Moor·Mounia Lalmas(Spotify), Ashton Anderson(University of Toronto). Sanna Passino는 Spotify 인턴십 중, Anderson은 Spotify 재직 중 이 연구에 참여했다.

취향이 움직이는 방향과 경유지에 대한 별도의 사고실험은 [취향의 길](./taste-paths.md)에 있다.

## 초록

온라인 플랫폼에서 사용자의 선호를 예측하는 문제를 다룬다. 최근 연구에 따르면 사용자의 선호는 시간에 따라 변하고, 사용자가 탐색의 지평을 넓히도록 돕는 일은 지속적인 이용을 이끌어 내는 데 중요하다. 기존 사용자 선호 모형의 대다수는 “A를 좋아하는 사용자는 B도 좋아하는 경향이 있다”와 같이 같은 시점에 나타나는 선호의 관계를 포착하려 한다. 이 논문에서는 그런 모형이 앞으로의 선호 변화를 내다보기는 어렵다고 주장한다. 이 문제를 해결하기 위해 사용자 선호가 변하는 과정의 밑바탕에 어떤 구조가 있는지 살펴본다.

이를 위해 항목 범주에 대한 사용자 선호를 시간에 따라 기술하는 **선호 전이 모형(Preference Transition Model, PTM)**을 제안한다. 이 모형은 시간이 흐르면서 항목 범주 사이에 일어나는 전이의 확률을 추정한다. 그 확률을 사용하면 과거 이용 기록을 바탕으로 사용자의 취향이 앞으로 어떻게 바뀔지 예측할 수 있다. 음악 스트리밍, 음식점 추천, 영화 추천이라는 세 영역의 자료에서 여러 예측 과제를 수행한 결과, PTM은 비교 방법들보다 대체로 좋은 성능을 보였다. 이어 음악 사례에서 모형이 학습한 구조를 조사하자, 사용자 선호 궤적에서 뚜렷한 규칙성이 드러났다. 이 결과는 시간에 따른 변화를 고려하면서 더 다양한 항목을 제안하는 차세대 추천 시스템의 설계에 도움이 될 수 있다.

**핵심어:** 추천 시스템, 시계열, 다양성, 사용자 모형화.

## 1. 서론

온라인 플랫폼은 사용자가 정보와 음성·영상 콘텐츠, 지식 저장소 등에 접근하는 방식을 바꾸었다. 30여 년의 연구와 실무는 두 가지가 이용자의 참여와 만족도를 높이는 데 큰 가치가 있음을 보여 주었다. 하나는 사용자의 선호를 학습하는 것이고, 다른 하나는 그 선호에 맞추어 이용 경험을 개인화하는 것이다. 추천 시스템은 이를 위한 핵심 구성 요소가 되었다 [3]. 추천 시스템은 방대한 항목 모음에서 길을 찾게 하고, 새 콘텐츠를 발견하도록 돕는다. 대개 여러 사용자 사이의 상관관계를 활용하는 선호 모형에 기반한다. 예를 들어 비틀스를 듣는 다른 사람들이 사이먼 앤 가펑클도 듣는다면, 비틀스를 좋아하는 사용자에게 사이먼 앤 가펑클을 추천할 수 있다.

그런데 선호 모형의 대다수는 선호를 정적으로 보고 같은 시점에 함께 나타나는 선호를 포착하려 한다. 다시 말해 “항목 A를 좋아한다는 사실은 항목 B에 대한 선호를 얼마나 잘 예측하는가?”를 묻는다. 이 모형들은 비슷한 항목을 찾아내는 데 효과적이지만, 사용자를 이른바 필터 버블 안에 가둘 수 있다 [30, 31]. 좁은 범위의 선호는 잘 활용해도 항목 공간에서 전혀 새로운 영역을 탐색하도록 돕기는 어렵다. 사용자에게는 추천 시스템이 계속 비슷한 것만 보여 줄 뿐 [27], 지평을 넓혀 주지는 않는다는 인상을 줄 수 있다.

온라인 플랫폼이 성숙하면서 사용자의 선호와 행동을 더 풍부하고 세밀하게 이해하게 되었다. 과거에 좋아했던 항목과 비슷한 것을 연결하는 전통적인 방식은 장기적인 이용의 중요한 측면을 포착하지 못한다는 증거가 있다. 특히 두 가지 결과가 두드러진다.

1. 장기간의 기록을 보면 온라인 플랫폼에서 사용자가 밟는 경로는 본질적으로 역동적이고, 선호는 유동적이다 [23]. 가령 음악 스트리밍 서비스에는 새 아티스트와 곡이 들어오고, 유행이 빠르게 변하며, 사용자 선호도 그와 함께 변한다.
2. 다양한 콘텐츠를 소비하는 것은 이용자의 참여 및 장기적인 만족과 관련이 있다 [10, 15, 20, 35]. 예를 들어 음악 스트리밍에 관한 최근 연구는 소비 다양성이 이용 지속 및 유료 구독 전환과 강하게 상관된다는 사실을 보여 준다 [4].

앞선 연구들은 바탕이 되는 선호 모형을 근본적으로 바꾸지 않고 이 문제들을 풀려 했다. 시간에 따른 선호 이동을 반영하기 위해 널리 쓰이는 선호 모형을 동적으로 확장한 여러 방식이 제안되었다 [9, 23]. 이런 모형은 선호 정보가 낡는 문제를 덜어 주지만, 선호 궤적 자체의 규칙성을 포착하지는 않는다. 오늘의 선호가 1년 전과 다를 수 있다는 점은 인정하지만, 1년 후 선호가 어떤 모습일지 예측하는 데 쓰기는 어렵다. 추천의 다양성이 부족한 문제에 대해서는 추천 묶음이 항목 공간의 여러 영역에 걸치도록 제약을 걸거나 [1], 추천을 다목적 문제로 다루자는 제안이 있었다 [39]. 이런 방법으로 다양한 항목을 노출할 수는 있겠지만, 사용자가 새 항목을 어떻게 발견하는지는 여전히 포착되지 않는다. 새로운 추천 항목이 사용자에게도 적절하려면, 그 발견 과정을 이해하는 일이 중요하다.

이 연구에서는 선호 궤적을 명시적으로 모형화해 이런 한계를 다룬다. 여러 사용자의 시점이 기록된 소비 이력에 접근할 수 있다고 가정한 뒤 다음과 같이 묻는다. **시점 t의 항목 A에 대한 선호는 시점 t+1의 항목 B에 대한 선호를 얼마나 잘 예측하는가?**

기존의 선호 모형 대다수와 달리 이 질문은 선호가 시간에 따라 움직이는 방식 자체의 구조를 살핀다. 사용자 선호의 변화에 어떤 규칙성이 있으며, 데이터로부터 이를 학습할 수 있다는 발상이다. 이를 위해 사용자가 항목 공간 안에서 어떻게 이동할지를 예측하는 동적 선호 모형 PTM을 제안한다. 핵심은 시점 t까지의 상호작용을 고려했을 때 t+1에 어떤 항목과 상호작용할 경향이 있는지를 나타내는 전이행렬이다. 전이행렬은 선호 변화의 밑바탕에 있는 구조를 풍부하게 표현하며 해석하기도 쉽다. 이 모형은 설계상 사용자의 선호 변화를 예상하여 그 경로를 따라간다. 나아가 모형이 찾아낸 전이 구조를 활용하면, 사용자를 항목 공간의 미탐색 영역으로 조금씩 안내해 의미 있게 다양성을 늘릴 수 있다.

세 응용 영역의 데이터셋 네 개와 여러 과제에서 모형의 성능을 검증했다. 다른 방법보다 사용자의 미래 선호를 대체로 더 정확히 예측했다. 그뿐 아니라 서로 멀리 떨어져 있을 수 있는 항목 공간의 영역 사이에서 유망한 경로를 찾아냈다. 그림 1이 그 예다. 음악 재생 자료에 모형을 적합한 다음, 학습한 전이행렬로 두 음악 장르 사이에서 가능성이 큰 궤적을 계산했다(계산 방식은 5.2.1절 참조). 이렇게 얻은 궤적에서 체계적으로 다양성을 높이는 추천으로 이어질 만한 통찰을 얻을 수 있다.

![원문 그림 1: 여러 출발 장르에서 도착 장르로 가는 장르 연결 그래프](https://belorin.github.io/figures/where-to-next-ko/figure-1.png)

**그림 1.** 음악 소비 이력이 주어지면 PTM은 출발 장르(초록)에서 도착 장르(빨강)로 가는 가장 가능성 높은 궤적을 자동으로 찾는다.

**논문의 구성.** 2절에서 관련 연구를 살펴보고, 3절에서 PTM을 소개한다. 4절에서 여러 데이터셋을 사용해 다른 방법과 예측 성능을 비교한다. 5절에서는 음악 선호 사례를 더 깊이 다루고, 모형이 음악 공간에서 의미 있는 구조를 발견한다는 점을 보여 준다. 6절에서 결론을 맺는다.

## 2. 관련 연구

이 연구는 여러 분야에 걸쳐 있다. 각각의 분야와 어떤 점에서 이어지고 다른지 살펴본다.

**동적 협업 필터링.** 이 연구는 넓게는 횟수 행렬을 다루는 동적 협업 필터링에 속한다. 전통적인 협업 필터링 모형은 사용자와 항목을 저차원 잠재 특징으로 표현한다. 크고 희소한 횟수 행렬을 다루는 대표적인 방법 중 하나는 사용자와 항목에 음이 아닌 잠재 특징을 부여하는 포아송 행렬 분해(PMF)다 [16]. 프로베니우스 노름을 최소화하는 행렬 분해도 성공적으로 쓰여 왔다 [36, 40]. 시간에 따라 달라지는 특징을 협업 필터링에 포함하는 것이 중요하다는 점 역시 여러 연구에서 지적되었다. Koren은 잘 알려진 동적 행렬 분해 방식인 timeSVD++를 제안했다 [23]. PMF에 시간에 따라 변하는 잠재 특징을 포함한 연구도 있다 [9]. Schein 등은 잠재 표현의 시간 변화를 반영하려고 베이즈 텐서 모형을 사용했고 [33], 다른 연구에서도 텐서 분해를 성공적으로 적용했다 [21, 38]. Acharya 등은 잠재 특징의 시간 변화에 감마 과정을 가정하지만, 그 추론 절차를 사용자나 항목이 많은 경우로 확장하기는 쉽지 않다 [2]. Li 등은 마르코프 사전 구조를 갖는 디리클레 분포로 잠재 표현을 구성한다 [25]. Gultekin과 Paisley는 잠재 특징을 칼만 필터로 갱신하는 가우시안 모형을 개발했다 [17]. PTM과 기존 방법의 주된 차이는 두 단계의 포아송–다항 계층 분포를 사용해 항목 범주별 이용 비중과 기간별 총 상호작용 횟수를 별개로 모형화한다는 것이다. 그러면 시간대에 따라 사용자의 활동량이 고르지 않은 현상을 적절히 반영할 수 있다.

**순차 추천 시스템.** 일부 연구자들은 순차 모형, 특히 순환 신경망(RNN)으로 동적 추천 문제의 여러 변형을 다뤘다. Wu 등은 순환 추천 네트워크를 소개했고 [37], Beutel 등은 순환 신경망 기반의 추천 시스템에서 문맥을 모형화하는 방법을 논의했다 [7]. 순환 신경망은 GRU4Rec과 같이 이용 세션을 단위로 하는 추천에도 흔히 쓰인다 [19]. 여기서는 짧은 세션보다 장기적인 사용자 선호 변화에 관심이 있으며, 선호가 시간에 따라 달라지는 방식을 사람이 해석할 수 있게 하는 데 초점을 맞춘다. 이 점에서 PTM은 문헌의 딥러닝 기반 순차 모형과 구별된다.

**추천 시스템의 다양성.** 이 논문에서 제안한 모형은 더 다양한 항목을 추천하고 새로운 항목 범주의 소비를 유도하는 데 응용할 수 있다. 전통적으로는 다양성을 여러 목적 가운데 하나로 넣는다. 이 연구에서는 접근을 달리해, 탐색해 볼 새 범주를 추천하는 데서 다양성이 나오도록 한다. 추천 시스템에서 다양성을 높이는 전통적 방법의 폭넓은 검토는 [24]와 거기에 인용된 문헌에 있다. 참여와 다양성의 관계를 스트리밍 플랫폼에서 다룬 [20]은 이 논문의 음악 응용과 특히 가깝다.

**다변량 과정 사이의 관계 추정.** 1절에서 밝혔듯이 PTM의 목적은 추천 시스템에서 항목 범주 사이의 관계를 추정하는 것이다. 이 접근은 통계와 인과 추론에서 다변량 과정 간 관계를 추정하는 기법과 닮았다. 특히 벡터 자기회귀(VAR) 과정은 시계열 사이의 인과적 상호작용을 찾는 데 전통적으로 쓰인다 [5, 14]. 4.3절에서는 PTM을 VAR 계열과 비교한다. 점과정 자료에도 같은 목적으로 혹스 과정이 사용되어 왔다 [26]. 더 일반적인 부류인 자기흥분 점과정(SEPP)도 상호작용 추정에 쓸 수 있다 [28]. VAR와 혹스 과정은 그레인저 인과성과 방향성 정보라는 두 관점 모두에서 서로 다른 과정 사이의 네트워크 구조를 추정하는 데 좋은 이론적 성질을 갖는다 [13, 14].

**상호작용 그래프의 질적 해석.** 이 연구의 일부는 여러 대상 사이에서 질적으로 의미 있는 네트워크 관계를 추출하는 기법과 연관된다. 특히 음악 스트리밍의 경우 PTM은 장르 간 경로와 사용자가 음악 공간을 탐색한 방식을 발견하는 데 쓰인다. 뉴스 기사들 사이에서 의미 있는 연결을 찾는 알고리즘을 제시한 Shahaf와 Guestrin의 연구 [34]는 이 맥락과 특히 관련이 깊으며, 5절의 분석에 아이디어를 제공했다.

**그 밖의 연구.** Dunlavy 등은 링크 예측 문제에서 과거 관측값을 가중 결합한 뒤 행렬 분해에 적용했다 [12]. 또한 이 논문의 모형은 사용자 선호의 동적 변화를 사용자의 전문성에 연결한 McAuley와 Leskovec의 연구와도 관련된다 [29]. 그 연구는 과거에 소비한 항목의 수와 유형에 따라 취향이 변할 것이라고 본다. 이 논문에서는 최근 관측에 더 큰 가중치를 주는 지수 가중 이동평균 분포가 시간에 따른 변화를 만들어 낸다.

## 3. 선호 전이 모형

이 절에서는 선호 전이 모형(PTM)을 구성한다. 먼저 기호를 소개하고 예측 문제를 정식화한 뒤, 모형과 그 추정·예측 방법을 자세히 설명한다.

### 3.1 기호와 문제 설정

M명의 사용자가 시간에 따라 항목과 상호작용한다고 하자. 각 항목은 N개 범주 중 하나에 속한다고 가정하며, 관측 기간을 T개의 시간 구간으로 나눈다. 범주의 정확한 정의는 적용 분야에 따라 달라진다. 계속 사용할 예로, 사용자가 여러 음악 장르의 곡을 듣는 스트리밍 서비스를 생각하자. 이 경우 항목 범주는 장르의 집합이다.

`nᵗᵢⱼ ∈ ℕ ∪ {0}`는 구간 t에 사용자 i가 범주 j에 속한 항목과 상호작용한 횟수다. 음악 스트리밍에서는 그 구간에 사용자 i가 장르 j의 곡을 재생한 횟수에 해당한다. 시점 t에서 사용자 i의 재생 횟수 벡터를 다음과 같이 정의한다.

**(1)** `nᵗᵢ = [nᵗᵢ₁, …, nᵗᵢₙ]`

구간 t의 사용자 i 활동량은 그 구간에서의 총 상호작용 횟수다.

**(2)** `ξᵗᵢ = Σⱼ nᵗᵢⱼ` (합의 범위는 j=1,…,N)

모든 사용자 i=1,…,M과 모든 구간 t=1,…,T에 대해 `ξᵗᵢ > 0`이라고 가정한다. 횟수와 활동량을 결합하면 시점 t의 범주별 분포를 얻는다.

**(3)** `πᵗᵢ = [πᵗᵢ₁, …, πᵗᵢₙ] = nᵗᵢ / ξᵗᵢ`

예측 문제는 다음과 같다. 모든 사용자에 대해 구간 1부터 T까지의 횟수 벡터 `{nᵗᵢ}`가 주어졌을 때, 각 사용자 i의 다음 구간 횟수 `nᵢ(T+1)` 또는 범주별 분포 `πᵢ(T+1)`를 예측한다. 아래에서 `xᵗᵢ`와 `xᵢ(t)`는 같은 표기다.

### 3.2 통계 모형

범주 사이의 관계를 알아내기 위해 횟수 `nᵗᵢ`와 그에 따르는 분포 `πᵗᵢ`가 시간에 따라 변하는 과정을 동적 통계 모형으로 기술한다. 이를 선호 전이 모형(PTM)이라 한다. 서로 다른 구간에서 나타나는 사용자 활동량의 수열과 범주별 분포의 수열을 함께 모형화하는 것이 목표다.

먼저 구간 t의 사용자 i가 보이는 범주별 선호 분포는 앞선 구간들의 분포를 결합한 값에 의존한다고 가정한다. `γ ∈ [0,1]`은 범주 공간을 평균적으로 얼마나 빠르게 탐색하는지를 나타내는 탐색 모수다. 모든 사용자에게 같은 γ를 적용한다. γ가 주어지면 각 구간의 범주 분포에 대해 지수 가중 이동평균(EWMA, [32])을 얻는다.

**(4)** `π̃ᵢ(t) = (1 − γ)π̃ᵢ(t−1) + γπᵢ(t)`, 초기값 `π̃ᵢ(1) = πᵢ(1)`.

식 (4)의 `π̃ᵢ(t)`에는 사용자가 항목 공간에서 밟아 온 모든 경로의 정보가 들어 있다. 최근 관측의 가중치가 크고, 앞선 관측의 가중치는 시간이 지날수록 지수적으로 작아진다. 이 이동평균에 범주 간 상호작용의 효과를 반영하여 다음 구간의 분포 `πᵢ(t+1)`를 가능한 한 잘 근사하려 한다.

둘째, 다음 구간의 활동량 `ξᵢ(t+1)`은 직전 구간의 활동량 `ξᵢ(t)`을 평균으로 하는 포아송 분포를 따른다고 가정한다. 다음 구간의 활동량이 주어졌을 때 범주별 횟수 `nᵢ(t+1)`는 다항 분포를 따른다. 그 확률 벡터는 이동평균 `π̃ᵢ(t)`에 범주 간 상호작용을 담은 N×N 확률행렬 A를 곱해 얻는다. 정리하면 다음과 같다.

**(5)** `ξᵢ(t+1) | ξᵢ(t) ∼ Poisson(ξᵢ(t))`; `nᵢ(t+1) | ξᵢ(t+1), π̃ᵢ(t) ∼ Multinomial(ξᵢ(t+1), π̃ᵢ(t) A)`.

확률행렬 A의 원소 `aⱼₖ`에는 두 조건이 있다. 모든 j, k에 대해 `aⱼₖ ≥ 0`이며, 모든 행 j에서 `Σₖ aⱼₖ = 1`이다.

식 (5)의 핵심은 활동량과 범주별 분포를 분리해 모형화한다는 것이다. 이 식은 범주를 상태로 놓는 1차 마르코프 연쇄와도 매우 비슷하다. γ=1을 가정하면 A의 원소를 간단히 해석할 수 있다. 사용자가 매 시점에 한 범주하고만 상호작용할 수 있고 시점 t에 범주 j를 선호한다면, `aⱼₖ`는 t+1에 범주 k로 전이할 확률이다.

**(6)** `aⱼₖ = P(t+1에 범주 k | t에 범주 j)`.

식 (6)은 A를 확률로 해석할 수 있게 하므로 범주 사이의 관계에 관한 여러 실용적인 질문에 답하는 데 도움이 된다. 5절에서 음악 장르 사이의 상호작용을 분석해 이를 보여 준다. 한편 `aⱼₖ`와 `aₖⱼ`가 같아야 한다는 제약은 없다. 따라서 항목 범주 사이에는 방향성이 생긴다.

![원문 그림 2: 같은 전이행렬을 서로 다른 두 사용자의 장르 분포에 적용한 예](https://belorin.github.io/figures/where-to-next-ko/figure-2.png)

**그림 2.** 음악 스트리밍에 적용한 PTM과 그 예측 방식. 장르 순서는 소울·뉴에이지·블루스다. 소울에서 출발한 사용자 1의 다음 분포는 (0.5, 0.4, 0.1), 뉴에이지에서 출발한 사용자 2의 다음 분포는 (0.2, 0.4, 0.4)다. 그림에서는 소울을 듣던 사람은 다음에 뉴에이지를, 뉴에이지를 듣던 사람은 블루스를 들을 가능성이 크다는 예를 든다. 소울에서 뉴에이지로 향하는 값과 뉴에이지에서 소울로 향하는 값은 서로 다르다.

### 3.3 모수 추정

γ와 A를 동시에 추정하는 것은 복잡하다. 최적화 과정에서 γ의 추정값을 바꿀 때마다 이동평균 분포 `{π̃ᵢ(t)}`를 모두 갱신해야 하므로 추론이 번거롭다. 예를 들어 (A,γ)의 목적함수에 좌표 하강법을 적용할 수도 있지만, γ의 값 하나를 고정하고 A를 추정하는 작업부터 계산 비용이 크다. 따라서 이 방법은 계산상 실용적이지 않다. 대신 두 단계를 제안한다. 우선 γ를 추정하고, 그 탐색 모수값을 조건으로 A를 추정한다.

#### 3.3.1 γ의 선택

이동평균 분포 `π̃ᵢ(t)`는 다음 구간의 분포 `πᵢ(t+1)`에 가까워야 한다. 범주 사이 전이의 효과는 별도로 A가 맡는다. 그러므로 A를 N×N 단위행렬 `Iₙ`으로 놓고 음의 로그우도(NLL)를 최소화할 수 있다. 각 사용자에 대해 후보 `γᵢ ∈ [0,1]` 가운데 아래의 대괄호 안 값을 최소화하는 값을 찾은 다음, 사용자 전체에 대해 평균한다.

**(7)** `γ = (1/M) Σᵢ argmin(γᵢ∈[0,1]) [−Σₜ Σⱼ nᵢⱼ(t+1) log π̃ᵢⱼ(t; γᵢ)]` (`t=1,…,T−1; j=1,…,N`).

초기값으로 `π̃ᵢⱼ(1) = (nᵢⱼ(1) + 1/N) / (ξᵢ(1) + 1)`을 사용해 log(0)을 피한다. 베이즈 관점에서 이 초기값은 모든 모수가 1/N인 디리클레 켤레 사전분포를 가정했을 때, 첫 구간 분포 `πᵢ(1)`에 대응하는 확률변수의 디리클레 사후분포 평균이다.

#### 3.3.2 γ가 주어졌을 때의 A 추정

선택한 γ가 주어지면 음의 로그우도를 최소화해 모형의 모수를 추정한다.

**(8)** `Â = argmin(A) {−Σₜ Σᵢ Σⱼ nᵢⱼ(t+1) log[Σₖ π̃ᵢₖ(t) aₖⱼ]}` (`t=1,…,T−1; i=1,…,M; j,k=1,…,N`).

이 목적함수 계산의 시간 복잡도는 `O(N Σₜ Σᵢ Σⱼ 𝟙{nᵢⱼ(t)>0})`이다. 따라서 횟수 행렬이 희소할 때 특히 유리하다. 최적화에는 Adam 알고리즘을 사용한다 [22].

### 3.4 예측

PTM의 성능은 미래의 횟수와 분포를 예측하는 능력으로 평가한다. 그러려면 두 양을 예측할 방법이 필요하다. 전이행렬 A의 추정값이 있을 때, 다음 구간의 범주별 비중은 `ξᵢ(t+1)`과 `π̃ᵢ(t)`이 주어졌을 때 `πᵢ(t+1)`의 조건부 기댓값으로 얻는다.

**(9)** `π̂ᵢ(t+1) = π̃ᵢ(t) A`.

다음 구간의 횟수 벡터를 예측할 때는 식 (5)에 의해 `E[ξᵢ(t+1) | ξᵢ(t)] = ξᵢ(t)`임을 이용하고, 반복기댓값 법칙을 적용한다.

**(10)** `n̂ᵢ(t+1) = ξᵢ(t) π̃ᵢ(t) A`.

그림 2는 모형과 그 예측 절차를 시각적으로 보여 준다.

## 4. 실험

사용자 선호에 대한 여러 동적 모형을 실험하여 PTM이 서로 다른 네 데이터셋에서 좋은 성능을 보인다는 것을 확인한다.

### 4.1 데이터셋

제안한 모형의 적용 범위를 보여 주기 위해 음악 스트리밍, 영화 평점, 음식점 추천의 세 영역에서 데이터셋을 고른다.

- **Spotify.** 음악 스트리밍 서비스 Spotify의 영국 사용자 표본이 남긴 재생 이력이다. 각 곡을 N=4,430개 음악 장르 중 하나에 할당했다. [공개 장르 지도](https://everynoise.com/)에서 그 장르들을 볼 수 있다.
- **Last.fm.** Last.fm 사용자 표본의 음악 스트리밍 이력이다 [8]. 각각의 재생 기록에 [Million Song Dataset의 Last.fm 자료](http://millionsongdataset.com/lastfm/)와 대응시킨 N=1,500개 태그 중 하나를 할당했다 [6]. [Last.fm 원자료](http://ocelma.net/MusicRecommendationDataset/lastfm-1K.html).
- **MovieLens 25M.** 사용자와 영화 평점의 짝으로 이루어진다 [18]. 각 영화는 N=1,128개 태그로 이루어진 태그 게놈에서 하나의 태그를 배정받는다. [데이터셋](https://grouplens.org/datasets/movielens/25m/).
- **Yelp.** 온라인 리뷰 서비스 Yelp의 음식점 리뷰다. 각 음식점은 N=192개 음식 유형 중 하나와 연결된다. [데이터셋](https://www.yelp.com/dataset).

모든 구간에 활동한 사용자만 분석에 포함하도록 원자료를 전처리했다. 전처리한 데이터셋의 기본 통계는 표 1에 있다. 각각 처음 T−1개 구간으로 모형을 학습하고, 마지막 구간으로 예측 성능을 평가했다.

**표 1. 데이터셋 요약 통계.** M은 사용자 수, N은 범주 수, T는 시간 구간 수다.

| 데이터셋 | M | N | T | 간격 | 시작 | 끝 |
| --- | --- | --- | --- | --- | --- | --- |
| Spotify | 10,000 | 4,430 | 18 | 분기 | 2016년 1분기 | 2020년 2분기 |
| Last.fm | 450 | 1,500 | 6 | 분기 | 2007년 3분기 | 2008년 4분기 |
| MovieLens | 1,320 | 1,128 | 5 | 연 | 2015 | 2019 |
| Yelp | 1,808 | 192 | 5 | 연 | 2015 | 2019 |

**옮긴이 주.** 표 1의 Spotify 평가 표본은 1만 명이다. [Spotify의 별도 연구 소개](https://research.atspotify.com/2021/04/finding-structure-in-users-evolving-listening-preferences)는 장기 청취 자료를 설명하면서 10만 명을 언급한다. 두 수를 같은 분석의 표본 크기로 바꾸어 쓰지 않았다. 본문 5.1절의 유료 전환 분석에는 별도 표본 8만 명이 쓰인다.

### 4.2 평가 과제와 지표

PTM과 비교 방법을 평가할 네 가지 예측 과제를 소개한다. 그림 3은 각 과제를 도식으로 보여 준다.

**총변동 거리.** 관측한 범주별 분포 `πᵢ(t)`와 예측 분포 `π̂ᵢ(t)`의 총변동 거리는 다음과 같다.

**(11)** `νᵢ(t) = (1/2) Σⱼ |πᵢⱼ(t) − π̂ᵢⱼ(t)|` (`j=1,…,N`).

두 분포가 같으면 최솟값 0이며, 최댓값은 1이다. 모형의 목표는 관측값과 예측값 사이의 총변동 거리를 최소화하는 것이다. 그림 3(a)와 같이 모든 사용자의 총변동 거리를 평균한 값(ATV)으로 평가한다. 이 과제는 모형이 사용자의 미래 활동을 각 범주에 배분한 전체 분포를 얼마나 잘 맞히는지 평가한다.

**증감(+/−).** `πᵢ(t)`에서 `πᵢ(t+1)`로 바뀔 때 범주별 소비 비중이 증가하는지 감소하는지를 예측한다. 단순한 이진 분류로 정식화할 수 있으며, ROC 곡선 아래의 면적(ROC-AUC)으로 평가한다. 그림 3(b)가 그 절차를 보여 준다. 이미 상호작용한 항목에 대해 앞으로 소비가 어떻게 달라질지 얼마나 잘 예측하는가를 보는 과제다.

**새 범주(t)와 새 범주(전체).** 사용자가 앞으로 어떤 새 범주와 상호작용할지를 예측한다. 음악을 예로 들면, 새 범주(t)에서 t+1에 재생한 장르는 t에 재생하지 않았으면 새 장르로 센다. 새 범주(전체)에서는 t+1 이전에 한 번도 재생하지 않은 장르만 새 장르로 센다. 이 역시 이진 분류이며 ROC-AUC와 정밀도–재현율 곡선 아래의 면적(PR-AUC)으로 평가한다. PR-AUC는 양성·음성 사례 수의 불균형을 더 잘 반영할 것으로 기대된다. 그림 3(c)에 예시가 있다. 두 과제는 사용자가 어떤 새로운 범주를 좋아할 가능성이 있는지 알아맞히는 능력을 평가한다.

![원문 그림 3: 총변동 거리, 증감, 새 범주 예측을 각각 보여 주는 도식](https://belorin.github.io/figures/where-to-next-ko/figure-3.png)

**그림 3.** 예측 과제의 시각화. 색의 농도는 각 범주의 소비 수준을 나타낸다. (a) 관측 분포와 예측 분포 간 총변동 거리, (b) 관측된 증감 방향과 예상한 증감 방향 비교, (c) 관측된 새 범주와 예측한 새 범주 비교.

### 4.3 비교 모형과 기준선

시간에 따른 사용자 선호를 모형화하는 다른 기법들을 PTM과 비교한다. 당시의 최신 방법과 단순한 기준선을 함께 포함했다.

**자기회귀 포아송 모형(Poisson AR).** 이전 시점 관측값에 따라 강도가 정해지는 포아송 분포를 횟수 벡터에 가정한다. `nᵢ(t+1) ∼ Poisson(λ)`, `λ = exp[log(nᵢ(t)+1) A]`이다. 지수와 로그는 벡터의 성분별로 적용한다. 음의 로그우도를 손실함수로 삼아 Adam으로 모수를 최적화한다.

**동적 포아송 분해(DPF) [9].** 사용자와 범주에 각각 시간 의존적인 K차원 잠재 특징 `uᵢ(t)`, `vⱼ(t)`를 배정한다. 두 특징은 각각 `Nₖ(uᵢ(t), σᵤ²Iₖ)`와 `Nₖ(vⱼ(t), σᵥ²Iₖ)`에서 다음 시점 값을 뽑는 가우시안 임의 보행으로 움직인다. 기준률 `ūᵢ`와 `v̄ⱼ`를 가정하면 `nᵢⱼ(t) ∼ Poisson(Σₖ exp[uᵢₖ(t)+ūᵢₖ] exp[vⱼₖ(t)+v̄ⱼₖ])`이다. 적합에는 [저자들이 제공한 코드](https://github.com/blei-lab/DynamicPoissonFactorization)를 사용했다. PTM과 DPF에는 두 가지 차이가 있다. 첫째, DPF는 사용자와 항목에 저계수 표현을 가정하지만 PTM은 그렇지 않다. 둘째, DPF는 사용자 선호의 진화를 예측할 수 없다고 가정해 임의 보행으로 모형화한다. 따라서 시점 t+1의 잠재 특징 기댓값은 직전의 값과 같다. 예를 들어 `E[uᵢ(t+1) | uᵢ(t)] = uᵢ(t)`이다. 반면 PTM은 범주별 횟수 확률과정의 변화가 완전히 무작위는 아니며, 일정한 구조를 갖는다고 가정한다.

**비음수 행렬 분해(NMF, 예를 들어 [36, 40]).** 여러 구간에 걸쳐 횟수를 평균한 M×N 행렬을 두 비음수 행렬 `W ∈ ℝ₊^(M×K)`와 `H ∈ ℝ₊^(N×K)`의 곱 `WHᵀ`으로 분해한다. 두 행렬의 계수는 K이며, 프로베니우스 노름을 최소화하여 구한다. 다음 구간의 횟수는 `n̂ᵢⱼ(t+1)=wᵢᵀhⱼ`로 예측한다. 두 벡터는 각각 W의 i번째 행, H의 j번째 행에 대응한다.

**직전 관측.** 다음 구간의 범주별 분포를 현재 구간의 분포로 예측한다. 재생 횟수의 증가나 감소도 직전 두 구간 사이에 관측된 차이로 예측한다. t를 기준으로 t+1의 새 범주를 예측할 때는 t−1의 범주별 상호작용 횟수를 사용한다. 이 방식은 A를 단위행렬로 두고 γ=1로 놓은 PTM의 특수한 경우다.

### 4.4 예측 성능

모든 모형을 네 과제에 적용한 결과를 표 2에 제시한다. PTM의 탐색 모수 γ는 식 (7)의 음의 로그우도 기준으로 선택했으며 표에 괄호로 표시한다.

**표 2. 네 데이터셋의 모형별 예측 성능.** 증감은 ROC-AUC, 새 범주는 ROC-AUC와 PR-AUC를 각각 보고한다. TV는 작을수록, AUC는 클수록 좋다. 각 데이터셋에서 지표별 최고 성능을 굵게 표시했다.

| 데이터셋 | 모형 | TV | 증감 AUC | 새 범주(t) ROC | 새 범주(t) PR | 새 범주(전체) ROC | 새 범주(전체) PR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Spotify | PTM (γ=0.360) | **0.378** | **0.698** | **0.944** | **0.267** | **0.889** | **0.039** |
| Spotify | Poisson AR | 0.416 | 0.663 | 0.915 | 0.190 | 0.854 | 0.033 |
| Spotify | DPF, K=5 | 0.909 | 0.512 | 0.849 | 0.051 | 0.849 | 0.016 |
| Spotify | NMF, K=50 | 0.509 | 0.646 | 0.914 | 0.189 | 0.853 | 0.025 |
| Spotify | 직전 관측 | 0.389 | 0.581 | 0.639 | 0.221 | — | — |
| Last.fm | PTM (γ=0.803) | **0.277** | **0.687** | **0.677** | 0.421 | 0.655 | 0.183 |
| Last.fm | Poisson AR | 0.320 | 0.646 | 0.648 | 0.420 | 0.600 | 0.174 |
| Last.fm | DPF, K=5 | 0.616 | 0.591 | 0.659 | 0.393 | **0.676** | **0.201** |
| Last.fm | NMF, K=50 | 0.294 | 0.684 | 0.669 | 0.416 | 0.607 | 0.150 |
| Last.fm | 직전 관측 | 0.301 | 0.591 | 0.634 | **0.433** | — | — |
| MovieLens | PTM (γ=0.495) | **0.601** | **0.685** | **0.800** | **0.269** | **0.790** | **0.134** |
| MovieLens | Poisson AR | 0.637 | 0.661 | 0.740 | 0.207 | 0.704 | 0.090 |
| MovieLens | DPF, K=5 | 0.791 | 0.548 | 0.736 | 0.155 | 0.724 | 0.072 |
| MovieLens | NMF, K=50 | 0.637 | 0.650 | 0.782 | 0.226 | 0.769 | 0.108 |
| MovieLens | 직전 관측 | 0.618 | 0.558 | 0.622 | 0.179 | — | — |
| Yelp | PTM (γ=0.439) | 0.549 | **0.716** | **0.864** | **0.326** | **0.834** | **0.145** |
| Yelp | Poisson AR | 0.597 | 0.683 | 0.836 | 0.267 | 0.791 | 0.110 |
| Yelp | DPF, K=5 | 0.855 | 0.584 | 0.793 | 0.151 | 0.766 | 0.066 |
| Yelp | NMF, K=50 | **0.542** | 0.714 | 0.825 | 0.307 | 0.724 | 0.077 |
| Yelp | 직전 관측 | 0.584 | 0.575 | 0.646 | 0.241 | — | — |

PTM은 대체로 다른 모형들보다 앞섰다. 예외는 Last.fm의 새 장르 예측과 Yelp의 총변동 거리다. Last.fm에서는 사용자 전체 이력을 기준으로 새 장르를 예측할 때 DPF가 PTM보다 조금 앞섰고, 직전 구간을 기준으로 새 장르를 예측할 때는 직전 관측 기준선이 가장 높은 PR-AUC를 보였다. Yelp에서는 총변동 거리를 최소화하는 과제에서 비음수 행렬 분해가 PTM보다 나았다. Last.fm과 Yelp는 상대적으로 작은 데이터셋이라 모수가 적은 단순한 접근이 유리할 수 있다. 자료량이 몇 자릿수 더 많은 Spotify에서는 PTM이 비교 방법들을 훨씬 큰 차이로 앞섰다.

결과를 살펴보면, 범주별 분포의 변화와 전체 활동량의 변화를 별개로 모형화한 것이 더 좋은 예측 성능에 결정적이었다. 이것이 PTM의 특징이며, 식 (5)의 두 단계로 구현한다. 범주 분포 `πᵢ(t)`는 활동량 `ξᵢ(t)`이 주어졌을 때의 분포로 모형화하는 데 비해, 비교 모형들은 횟수 `nᵢ(t)`를 직접 모형화하여 결합분포를 추론한다. 다른 설계 선택과 구별해서 이 차이의 영향을 가장 잘 볼 수 있는 비교는 Poisson AR와 PTM이다. 두 모형 모두 전이행렬로 선호의 변화를 기술하지만, 전자는 횟수를, 후자는 비중을 직접 예측한다. 여기서 다룬 데이터에는 후자가 더 잘 맞았다. 비교적 긴 구간을 썼는데도 사용자 활동량은 구간마다 큰 차이가 났다. 횟수를 직접 모형화하면 구간별 활동량 차이에 범주 사이 관계의 효과가 뒤섞이는 것으로 보인다.

요컨대 PTM은 여러 데이터셋과 과제에서 좋은 성능을 거뒀다. 시간에 따른 취향을 예측할 때 선호 궤적을 명시적으로 모형화하는 것이 도움이 되는 것으로 보인다. 이런 개선은 변화하는 사용자의 필요를 미리 반영하는 추천 시스템으로 이어질 수 있다. 궤적을 명시적으로 모형화하는 일에는 한 가지 큰 이점이 더 있다. 선호 그래프의 구조를 직접 조사하고, 해당 영역에 대한 질적인 이해를 얻을 수 있다는 점이다. 다음 절에서는 Spotify 데이터로 PTM이 실제 영역의 선호 변화를 이해하고 해석하는 데 어떻게 쓰이는지 살펴본다.

## 5. Spotify 사례 연구

4.1절에서 소개한 Spotify 데이터셋을 더 깊이 살펴본다. 먼저 모형 개발의 출발점이 된 두 가정을 검토한다. 그런 다음 PTM이 학습한 전이행렬 A를 분석하여, 이 행렬에서 음악 공간에 관한 의미 있고 해석 가능한 통찰을 얻을 수 있음을 보여 준다.

### 5.1 변화와 다양성

1절에서 논의했듯이 모형의 출발점은 두 가지 관찰이다. 첫째, 사용자 선호는 시간에 따라 변한다. 둘째, 소비가 다양할수록 이용자의 참여가 활발하다. 이 절에서는 두 관찰을 실제 자료로 검토한다.

**선호는 시간에 따라 변한다.** 사용자가 듣는 장르가 어떻게 바뀌는지 보기 위해, 사용자별로 데이터셋의 첫 분기 장르 분포와 그 뒤의 각 분기 t=2,…,18의 분포 사이 총변동 거리 `|πᵢ(1) − πᵢ(t)|/2`를 계산했다. 여기서 절댓값은 각 성분 절댓값의 합이다. 그림 4는 분기마다 그 거리의 히스토그램을 커널 밀도 추정으로 평활화한 것이다. 평균적으로 사용자의 청취는 2016년 1분기에 재생한 장르에서 점차 멀어졌고, 시간이 지날수록 차이가 커지는 것으로 보인다.

![원문 그림 4: 2016년 1분기 장르 분포와 이후 분기 분포 사이의 거리 밀도](https://belorin.github.io/figures/where-to-next-ko/figure-4.png)

**그림 4.** 2016년 1분기를 기준으로 계산한 총변동 거리의 추정 밀도. 가로축은 총변동 거리, 세로축은 밀도다.

**다양성은 참여와 관련된다.** 다음으로 새 장르의 발견과 사용자의 유료 구독 전환 성향이 상관된다는 것을 보여 준다. 4절의 데이터셋에 더해, 2019년 전에 Spotify에 가입한 사용자 8만 명의 데이터를 사용했다. 모두 2019년 3월 1일부터 9월 30일까지 무료 광고 지원 서비스를 계속 이용했다. 그해 10월 1일부터 31일 사이 표본의 절반은 프리미엄 유료 구독으로 전환했고 나머지는 전환하지 않았다. 각 사용자의 재생을 3월 1일~8월 31일과 9월 1일~9월 30일 두 묶음으로 나눴다. 사용자가 재생한 각 곡의 장르를 확인해 9월에 재생한 서로 다른 장르 가운데 처음 재생한 장르의 비율과, 9월에 재생한 서로 다른 장르의 총수를 계산했다.

그림 5는 두 사용자 집단에 대해 장르 총수에 따른 새 장르의 평균 비율을 그린 것이다. 들은 장르 수, 즉 여기서 활동 수준을 나타내는 척도가 같을 때도, 유료 구독으로 전환한 사용자들(서비스를 특히 마음에 들어 했을 것으로 추정되는 사람들)은 전환하지 않은 사람들보다 9월에 새 장르를 유의하게 더 높은 비율로 들었다. 이는 사용자가 음악 공간의 새로운 영역을 탐색하도록 돕는 일이 참여와 만족도를 높이는 데 도움이 될 수 있음을 시사한다.

![원문 그림 5: 9월에 들은 장르 수와 새 장르의 비율을 구독 전환에 따라 비교한 그래프](https://belorin.github.io/figures/where-to-next-ko/figure-5.png)

**그림 5.** 2019년 9월에 재생한 전체 장르 수(가로축)에 따른 새 장르의 비율(세로축). 새 장르인지 판단하는 기준 기간은 3월 1일부터 8월 31일까지다. 파랑은 유료 구독 전환 집단, 빨강은 미전환 집단이다.

### 5.2 선호 궤적의 구조

PTM이 학습한 전이행렬 A를 들여다보자. 이 행렬은 항목 범주 사이의 일종의 거리를 나타내는 그래프의 가중 인접행렬로 볼 수 있다. 음악 스트리밍의 경우 이를 **장르 상호작용 그래프(Genre Interaction Graph, GIG)**라고 부른다.

우선 사용자가 시점 t에 듣던 장르를 t+1에도 계속 들을 가능성이 크므로, 그래프에는 가중치가 높은 자기 고리가 있으리라고 예상할 수 있다. 그 고리가 A의 대각 원소에 해당한다. 그림 6은 이 대각 원소 `aⱼⱼ`를 장르 인기도 순으로 표시한다. 사용자는 인기 있는 장르에 해당하는 상태에 높은 확률로 머물지만, 인기도가 낮은 쪽에서는 그 상태를 떠날 가능성이 더 크다.

![원문 그림 6: 인기도 순으로 본 자기 전이 확률의 산점도와 히스토그램](https://belorin.github.io/figures/where-to-next-ko/figure-6.png)

**그림 6.** A의 대각 원소 산점도와 히스토그램. (a) 인기도 순으로 정렬한 장르 ID에 따른 자기 전이 확률, (b) 자기 전이 확률 구간별 빈도.

이제 서로 다른 장르 간 전이를 나타내는 대각선 밖의 원소를 보자. 전이 구조를 조사하면 장르 관계에 대해 다음과 같은 질문에 답할 수 있다.

1. **두 장르 i와 j를 가장 잘 잇는 장르는 무엇인가?** i에서 중간 장르 k로, k에서 j로 가는 전이 확률을 곱해서 가장 큰 값을 주는 k를 찾는다.

   **(12)** `ĝ = argmax(k∈{1,…,N}∖{i,j}) aᵢₖ aₖⱼ`.

2. **장르 i를 재생한 사용자가 다음 구간에 재생할 가능성이 가장 높은 다른 장르는 무엇인가?** i에서 다른 장르로 가는 전이 값 가운데 가장 큰 것을 고른다.

   **(13)** `ĝ = argmax(k∈{1,…,N}∖{i}) aᵢₖ`.

3. **관계가 가장 비대칭적인 장르는 무엇인가?** PTM의 방향성을 이용해 `aᵢⱼ`와 `aⱼᵢ`가 가장 다른 장르 쌍을 찾을 수 있다. 그 차이의 절댓값으로 순위를 매긴다.

   **(14)** `dᵢⱼ = |aᵢⱼ − aⱼᵢ|`.

표 3은 추정한 GIG로부터 앞의 질문에 답하는 몇 가지 예다. 장르 쌍 (i,j)마다 i에서 j로 갈 때와 그 반대 방향에 각각 가장 잘 연결하는 장르를 쓰고, 각 장르에서 도달할 가능성이 큰 장르들도 나열했다. 표 3의 전이는 질적으로 의미가 있고 직관과도 맞는다. 예를 들어 Spotify가 캐나다 팝으로 분류하는 장르(Justin Bieber, Shawn Mendes, The Weeknd)에서 랩의 하위 장르인 트랩(Migos, Ty Dolla $ign, Lil Uzi Vert)으로 가장 잘 연결하는 장르는 토론토 랩(Drake, Tory Lanez, PARTYNEXTDOOR)으로 추정된다. 또 개러지 록(The Black Keys 등)에서 매드체스터(Oasis, Joy Division 등)로는 셰필드 인디(Arctic Monkeys 등)를 거쳐 연결될 수 있다. 스트리밍 서비스가 사용자의 선호를 다양하게 하려는 목적을 가진다면, 이 연결들이 유용한 길잡이가 될 수 있다.

PTM에는 지리를 명시적으로 입력하지 않았는데도 결과에 지리적 특징이 여럿 담겼다. 예를 들어 표에 나온 이탈리아의 두 장르에서 추정한 상위 전이는 이탈리아 음악을 향한다. 인디트로니카를 대표하는 Rüfüs Du Sol과 Empire of the Sun, 네오사이키델릭을 대표하는 Tame Impala가 호주 아티스트라는 사실도 두 장르를 호주의 사이키델릭 장르가 잇는 이유를 설명해 준다.

어떤 관계에서는 연결 방향이 중요하다. 팝과 랩을 가장 잘 잇는 장르는 어느 방향에서나 팝 랩이지만, 인디트로니카와 네오사이키델릭은 그렇지 않다. 그림 2에서 도식으로 보여 줬듯 PTM은 장르 사이의 방향성을 담고 있다. 이를 강조하기 위해 표 4에 가장 비대칭적인 장르 쌍을 제시했다. 어느 경우든 장르 2 청자가 이후 장르 1을 들을 가능성이 그 반대보다 훨씬 컸다. 이는 여러 사례에서 직관적으로 이해할 수 있다. 게다가 가장 비대칭적인 관계는 흔히 위계 관계이기도 하다. 가령 샹송은 빈티지 샹송을 포함하며, 연주곡 포스트록과 폴란드 포스트록의 관계도 비슷하다. 따라서 GIG에서 장르 위계를 추출할 가능성도 있다.

**표 3. 추정된 장르 상호작용 그래프의 전이 예시.** 두 경유 열은 각각 한 장르를 거쳐 1→2, 2→1로 갈 때의 경유 장르다. 우측 두 열은 각 출발점에서 전이 값이 큰 장르들이다.

| 장르 1 | 장르 2 | 1→2 경유 | 2→1 경유 | 1에서 상위 도달 장르 | 2에서 상위 도달 장르 |
| --- | --- | --- | --- | --- | --- |
| pop | rap | pop-rap | pop-rap | UK pop, dance pop, electropop | UK hip-hop, melodic rap, trap, ATL hip-hop |
| Canadian pop | trap | rap | Toronto rap | pop, rap, pop rap, R&B, Toronto rap | Toronto rap, ATL hip-hop, southern hip-hop |
| melodic rap | underground hip-hop | emo rap | trap | emo rap, vapor trap, DFW rap | UK alternative hip hop, vapor trap |
| garage rock | Madchester | Sheffield indie | Sheffield indie | modern alternative rock, Sheffield indie | Britpop, modern rock, rock, dance rock |
| moombahton | reggaeton | latin hip-hop | latin hip-hop | deep tropical house, electro house | latin, latin hip hop, trap latino, reggaeton flow |
| EDM | chillwave | progressive house | progressive house | tropical house, electro house, dance pop | indietronica, electronica, indie soul |
| indietronica | neo-psychedelic | alternative dance | Australian psych | electropop, vapor soul, indie pop | Australian psych, Edmonton indie, indie soul |
| Italian pop | Italian folk rock | classic Italian pop | Italian alternative | Italian arena pop, classic Italian pop | Italian alternative, Italian indie folk |

**옮긴이 주.** 캐나다 팝→트랩의 경유 장르가 원문의 설명에는 Toronto rap, 표 3의 1→2 열에는 rap으로 나온다. 번역에서도 양쪽을 그대로 살렸다.

**표 4. 추정된 장르 상호작용 그래프에서 가장 비대칭적인 관계.** `a₁₂`는 1→2, `a₂₁`은 2→1 전이 값이다.

| 장르 1 | 장르 2 | a₁₂ | a₂₁ |
| --- | --- | --- | --- |
| jam band | jamgrass | 0.0014 | 0.87 |
| Galician rock | Galician indie | 0.0030 | 0.70 |
| British choir | cathedral choir | 0.0035 | 0.45 |
| focus | jamgrass | 0.0002 | 0.44 |
| instrumental post-rock | Polish post-rock | 0.0019 | 0.43 |
| chanson | vintage chanson | 0.0019 | 0.43 |

#### 5.2.1 가능성이 가장 높은 궤적

두 장르 i와 j가 주어졌을 때, A를 이용해 각각의 전이가 가능성이 높은 순서로 두 장르를 연결할 수도 있다. 이를 위해 Shahaf와 Guestrin의 기준 [34]을 응용한다. `i, g₁, …, gₖ, j`라는 장르열 가운데 **가장 약한 한 구간의 전이 값** `minₖ a(gₖ,gₖ₊₁)`을 최대화하는 순서를 찾는다. 또한 목적함수에 정규화 항을 더해 긴 장르열에 작은 벌점을 부과한다.

그림 7에 이렇게 찾은 궤적 일부를 제시했다. 출발 장르의 집합(초록)과 도착 장르의 집합(빨강)을 주고, 가능한 모든 출발–도착 쌍의 궤적이 이루는 부분 그래프를 그렸다. 이 구조도 직관과 잘 맞는다. 예를 들어 클래식에서 출발하면 후기 낭만주의가 보다 현대적인 장르로 들어서는 관문이 되어, 수 세기에 걸친 음악사를 연결한다. 마찬가지로 밝고 편안한 전자음악 하위 장르인 트로피컬 하우스는 EDM(전자 댄스 음악)을 음악 공간의 많은 영역과 연결한다.

우리는 이런 궤적을 다양성을 높이는 추천에 활용할 수 있다고 본다. 사용자의 현재 선호에서 멀리 떨어진 목표 장르가 주어졌을 때, 그래프를 이용해 한 번에 감당할 만한 한 걸음씩 그곳으로 조금씩 가까워지는 경로를 펼쳐 놓을 수 있다.

![원문 그림 7: EDM과 클래식에서 여러 도착 장르로 이어지는 추정 궤적](https://belorin.github.io/figures/where-to-next-ko/figure-7.png)

**그림 7.** 초록의 출발점과 빨강의 도착점의 모든 쌍을 각각 가능성이 가장 높은 궤적으로 이어 얻은 그래프. 궤적은 PTM 전이행렬 A로부터 자동으로 계산했다.

### 5.3 항목 공간의 시각화

마지막으로 학습한 표현을 사용하면 장르들이 어떤 거시적 구조를 이루는지 이해할 수 있다. 각 원소에 로그를 적용한 `log(A)`의 한 행을 유클리드 공간에서 어떤 장르를 나타내는 N차원 벡터로 해석할 수 있다. 모든 장르를 음악에서 의미 있는 두 축인 템포와 에너지 위에 사영한다. 각 축은 기준 장르 두 개의 벡터 차이로 구체화했다. 템포 축은 `speedcore − slow core`, 에너지 축은 `death metal − calming instrumental`로 정했다. 사영 결과는 그림 8에 제시했다. 템포와 에너지 사이에는 상관계수 r=0.39의 유의한 관계가 있었다. 나아가 사용자가 장르 사이에서 전이하는 방식에 관한 자료만으로도, 장르를 의미 있는 공간 안에 위치시킬 수 있었다.

![원문 그림 8: 장르 전이 행렬의 로그를 템포와 에너지 방향으로 사영한 산점도](https://belorin.github.io/figures/where-to-next-ko/figure-8.png)

**그림 8.** 로그 전이행렬의 각 행을 직관적으로 템포(가로축)와 에너지(세로축)에 해당하는 두 방향으로 사영했다.

## 6. 결론

이 논문에서는 항목에 대한 사용자 선호의 동적 모형인 선호 전이 모형(PTM)을 제안했다. 이 모형은 사용자가 기존 항목 범주와 시간에 따라 몇 번 상호작용했는지를 나타내는 횟수 행렬의 수열에 잘 맞는다. 중요한 특징은 각 구간에서 사용자의 활동량과 그 활동이 항목 범주마다 어떻게 나뉘는지를 별도로 모형화한다는 데 있다. 실제 자료에서 이 분리가 항목 범주 간 의미 있는 관계를 학습하는 데 중요하다는 것을 확인했다.

여러 데이터셋에서 PTM을 다른 모형 및 기준선과 비교한 결과, 전반적으로 PTM이 다른 방법들을 앞섰다. 또한 이 모형의 산출물인 항목 범주 간 전이 확률 행렬은 해석하기 쉽다. 음악 스트리밍 플랫폼 Spotify의 사례로 이를 보였다.

후속 연구의 가능성도 여럿 있다. 현재 PTM의 행렬 A에는 N²개의 모수가 있으므로 범주 수 N이 커지면 확장성이 좋지 않다. 범주가 많다면 A의 저계수 근사를 고려할 수 있다. 또 나이 같은 사용자 특성에 따라 탐색 모수를 다르게 정하면, 인구통계나 그 밖의 특성에 따라 선호가 바뀌는 방식이 어떻게 달라지는지 알아볼 수 있다. 이 연구에서는 전이행렬 A가 모든 사용자에게 공통이라고 가정했다. 음악 분야의 앞선 연구는 재생 습관을 바탕으로 사용자들을 의미 있는 집단으로 효율적으로 분류할 수 있음을 보였다 [11]. 원칙적으로 이 군집 구조를 이용해 집단마다 다른 전이행렬 A 또는 탐색 모수 γ를 적용할 수 있다.

요약하면, 사용자의 원래 상호작용 기록에서 선호 궤적을 명시적으로 모형화하면 여러 예측 과제에서 더 좋은 성능을 내는 동시에 선호가 시간에 따라 달라지는 모습을 유용하고 해석 가능한 형태로 학습할 수 있다. 이런 사용자 선호 모형은 취향이 시간의 흐름에 따라 변하는 환경이나, 다양하고 새로운 항목을 체계적으로 추천하는 시스템을 설계할 때 가치가 있을 수 있다.

## 참고문헌

원문 번호와 서지 제목을 유지했다.

1. Zeinab Abbassi, Vahab S. Mirrokni, and Mayur Thakur. 2013. Diversity Maximization under Matroid Constraints. In Proceedings of the 19th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (KDD ’13). Association for Computing Machinery, New York, NY, USA, 32–40.

2. Ayan Acharya, Joydeep Ghosh, and Mingyuan Zhou. 2015. Nonparametric Bayesian Factor Analysis for Dynamic Count Matrices (Proceedings of Machine Learning Research, Vol. 38), Guy Lebanon and S. V. N. Vishwanathan (Eds.). PMLR, San Diego, California, USA, 1–9.

3. Gediminas Adomavicius and Alexander Tuzhilin. 2005. Toward the next generation of recommender systems: a survey of the state-of-the-art and possible extensions. IEEE Transactions on Knowledge and Data Engineering 17, 6 (2005), 734–749.

4. Ashton Anderson, Lucas Maystre, Ian Anderson, Rishabh Mehrotra, and Mounia Lalmas. 2020. Algorithmic Effects on the Diversity of Consumption on Spotify. In Proceedings of The Web Conference 2020 (Taipei, Taiwan) (WWW ’20). Association for Computing Machinery, New York, NY, USA, 11 pages.

5. Andrew Arnold, Yan Liu, and Naoki Abe. 2007. Temporal Causal Modeling with Graphical Granger Methods. In Proceedings of the 13th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (San Jose, California, USA) (KDD ’07). Association for Computing Machinery, New York, NY, USA, 66–75.

6. Thierry Bertin-Mahieux, Daniel P.W. Ellis, Brian Whitman, and Paul Lamere. 2011. The Million Song Dataset. In Proceedings of the 12th International Conference on Music Information Retrieval (ISMIR 2011).

7. Alex Beutel, Paul Covington, Sagar Jain, Can Xu, Jia Li, Vince Gatto, and Ed H. Chi. 2018. Latent Cross: Making Use of Context in Recurrent Recommender Systems. In Proceedings of the Eleventh ACM International Conference on Web Search and Data Mining (Marina Del Rey, CA, USA) (WSDM ’18). Association for Computing Machinery, New York, NY, USA, 46–54.

8. O. Celma. 2010. Music Recommendation and Discovery in the Long Tail. Springer.

9. Laurent Charlin, Rajesh Ranganath, James McInerney, and David M. Blei. 2015. Dynamic Poisson Factorization. In Proceedings of the 9th ACM Conference on Recommender Systems (Vienna, Austria) (RecSys ’15). Association for Computing Machinery, New York, NY, USA, 155–162.

10. Munmun De Choudhury, Scott Counts, and Mary Czerwinski. 2011. Identifying Relevant Social Media Content: Leveraging Information Diversity and User Cognition. In Proceedings of the 22nd ACM Conference on Hypertext and Hypermedia (Eindhoven, The Netherlands) (HT ’11). Association for Computing Machinery, New York, NY, USA, 161–170.

11. Paolo Dragone, Rishabh Mehrotra, and Mounia Lalmas. 2019. Deriving Userand Content-Specific Rewards for Contextual Bandits. In The World Wide Web Conference (San Francisco, CA, USA) (WWW ’19). Association for Computing Machinery, New York, NY, USA, 2680–2686.

12. Daniel M. Dunlavy, Tamara G. Kolda, and Evrim Acar. 2011. Temporal Link Prediction Using Matrix and Tensor Factorizations. ACM Trans. Knowl. Discov. Data 5, 2, Article 10 (Feb. 2011), 27 pages.

13. Michael Eichler, Rainer Dahlhaus, and Johannes Dueck. 2017. Graphical Modeling for Multivariate Hawkes Processes with Nonparametric Link Functions. Journal of Time Series Analysis 38, 2 (2017), 225–242.

14. Jalal Etesami, Negar Kiyavash, Kun Zhang, and Kushagra Singhal. 2016. Learning Network of Multivariate Hawkes Processes: A Time Series Approach. In Proceedings of the Thirty-Second Conference on Uncertainty in Artificial Intelligence (Jersey City, New Jersey, USA) (UAI’16). AUAI Press, Arlington, Virginia, USA, 162–171.

15. Daniel Fleder and Kartik Hosanagar. 2009. Blockbuster Culture’s Next Rise or Fall: The Impact of Recommender Systems on Sales Diversity. Management Science 55, 5 (2009), 697–712.

16. Prem Gopalan, Jake M. Hofman, and David M. Blei. 2015. Scalable Recommendation with Hierarchical Poisson Factorization. In Proceedings of the Thirty-First Conference on Uncertainty in Artificial Intelligence (Amsterdam, Netherlands) (UAI’15). AUAI Press, Arlington, Virginia, USA, 326–335.

17. S. Gultekin and J. Paisley. 2014. A Collaborative Kalman Filter for Time-Evolving Dyadic Processes. In 2014 IEEE International Conference on Data Mining. 140–149.

18. F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Trans. Interact. Intell. Syst. 5, 4, Article 19 (2015).

19. Balázs Hidasi, Alexandros Karatzoglou, Linas Baltrunas, and Domonkos Tikk. [n.d.]. Session-based Recommendations with Recurrent Neural Networks. In 4th International Conference on Learning Representations, ICLR 2016, year = 2016, Yoshua Bengio and Yann LeCun (Eds.). San Juan, Puerto Rico.

20. David Holtz, Ben Carterette, Praveen Chandar, Zahra Nazari, Henriette Cramer, and Sinan Aral. 2020. The Engagement-Diversity Connection: Evidence from a Field Experiment on Spotify. In Proceedings of the 21st ACM Conference on Economics and Computation (Virtual Event, Hungary) (EC ’20). Association for Computing Machinery, New York, NY, USA, 75–76.

21. Alexandros Karatzoglou, Xavier Amatriain, Linas Baltrunas, and Nuria Oliver. 2010. Multiverse Recommendation: N-Dimensional Tensor Factorization for Context-Aware Collaborative Filtering. In Proceedings of the Fourth ACM Conference on Recommender Systems (Barcelona, Spain) (RecSys ’10). Association for Computing Machinery, New York, NY, USA, 79–86.

22. Diederik P. Kingma and Jimmy Ba. 2015. Adam: a Method for Stochastic Optimization. In 3rd International Conference on Learning Representations, ICLR, Yoshua Bengio and Yann LeCun (Eds.). San Diego, CA, USA.

23. Yehuda Koren. 2009. Collaborative Filtering with Temporal Dynamics. In Proceedings of the 15th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (Paris, France) (KDD ’09). Association for Computing Machinery, New York, NY, USA, 447–456.

24. Matevž Kunaver and Tomaž Požrl. 2017. Diversity in recommender systems – A survey. Knowledge-Based Systems 123 (2017), 154–162.

25. Bin Li, Xingquan Zhu, Ruijiang Li, Chengqi Zhang, Xiangyang Xue, and Xindong Wu. 2011. Cross-Domain Collaborative Filtering over Time (IJCAI’11). AAAI Press, 2293–2298.

26. Scott W. Linderman and Ryan P. Adams. 2014. Discovering Latent Network Structure in Point Process Data. In Proceedings of the 31st International Conference on International Conference on Machine Learning - Volume 32 (Beijing, China) (ICML’14). II–1413–II–1421.

27. Hao Ma, Xueqing Liu, and Zhihong Shen. 2016. User Fatigue in Online News Recommendation. In Proceedings of the 25th International Conference on World Wide Web. Montreal, QC, Canada.

28. B. Mark, G. Raskutti, and R. Willett. 2019. Network Estimation From Point Process Data. IEEE Transactions on Information Theory 65, 5 (2019), 2953–2975.

29. Julian John McAuley and Jure Leskovec. 2013. From Amateurs to Connoisseurs: Modeling the Evolution of User Expertise through Online Reviews. In Proceedings of the 22nd International Conference on World Wide Web (Rio de Janeiro, Brazil) (WWW ’13). Association for Computing Machinery, New York, NY, USA, 897– 908.

30. Tien T. Nguyen, Pik-Mai Hui, F. Maxwell Harper, Loren Terveen, and Joseph A. Konstan. 2014. Exploring the Filter Bubble: The Effect of Using Recommender Systems on Content Diversity. In Proceedings of the 23rd International Conference on World Wide Web (Seoul, Korea) (WWW ’14). Association for Computing Machinery, New York, NY, USA, 677–686.

31. Eli Pariser. 2011. The Filter Bubble: What the Internet Is Hiding from You.

32. S.W. Roberts. 1959. Control Chart Tests Based on Geometric Moving Averages. Technometrics 1, 3 (1959), 239–250.

33. Aaron Schein, John Paisley, David M. Blei, and Hanna Wallach. 2015. Bayesian Poisson Tensor Factorization for Inferring Multilateral Relations from Sparse Dyadic Event Counts. In Proceedings of the 21th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (Sydney, NSW, Australia) (KDD ’15). Association for Computing Machinery, New York, NY, USA, 1045– 1054.

34. Dafna Shahaf and Carlos Guestrin. 2010. Connecting the Dots between News Articles. In Proceedings of the 16th ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (Washington, DC, USA) (KDD ’10). Association for Computing Machinery, New York, NY, USA, 623–632.

35. Johan Ugander, Lars Backstrom, Cameron Marlow, and Jon Kleinberg. 2012. Structural diversity in social contagion. Proceedings of the National Academy of Sciences 109, 16 (2012), 5962–5966.

36. Y. Wang and Y. Zhang. 2013. Nonnegative Matrix Factorization: A Comprehensive Review. IEEE Transactions on Knowledge and Data Engineering 25, 6 (2013), 1336– 1353.

37. Chao-Yuan Wu, Amr Ahmed, Alex Beutel, Alexander J. Smola, and How Jing. 2017. Recurrent Recommender Networks. In Proceedings of the Tenth ACM International Conference on Web Search and Data Mining (Cambridge, United Kingdom) (WSDM ’17). Association for Computing Machinery, New York, NY, USA, 495–503.

38. Liang Xiong, Xi Chen, Tzu-Kuo Huang, Jeff Schneider, and Jaime G. Carbonell. 2010. Temporal Collaborative Filtering with Bayesian Probabilistic Tensor Factorization. 211–222.

39. Mi Zhang and Neil Hurley. 2008. Avoiding Monotony: Improving the Diversity of Recommendation Lists. In Proceedings of the 2008 ACM Conference on Recommender Systems (RecSys ’08). Association for Computing Machinery, New York, NY, USA, 123–130.

40. Sheng Zhang, Weihong Wang, James Ford, and Fillia Makedon. 2006. Learning from Incomplete Ratings Using Non-negative Matrix Factorization. 549–553.

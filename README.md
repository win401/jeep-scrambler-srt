# Beyond the Road | Jeep Wrangler Scrambler SRT

React + TypeScript + Three.js로 제작한 포트폴리오용 인터랙티브 브랜드 사이트입니다. [Jeep 공개 자료](https://www.jeep.com/news/wrangler-scrambler-srt-concept.html)와 [Car and Driver 사진](https://www.caranddriver.com/photos/a74316800/jeep-wrangler-scrambler-srt-concept-revealed-gallery/)을 참고해 외형을 직접 구성했습니다. 제조사 CAD가 아니며, 비율과 실내, 하부 및 가동부의 구조는 시각화를 위한 추정입니다.

## 실행

- Node.js 22.12 이상에서 `npm ci` 후 `npm run dev` 실행
- [스토리](http://127.0.0.1:3123/)에서 스크롤, 상단 메뉴 또는 좌우 방향키로 다섯 장면 이동
- [로컬 스튜디오](http://127.0.0.1:3123/?studio)에서 드래그로 회전하고 휠 또는 핀치로 확대
- `npm run build`로 타입 검사 및 배포 파일 생성

## 3D 운전석

[운전석에서 바로 보기](https://jeep-scrambler-srt.vercel.app/#cockpit)에서 스크롤하거나 재생 버튼으로 주행합니다. 3D 스튜디오와 주행 화면에서 같은 운전석을 사용합니다. 주행 중에는 한 대의 후방 카메라가 같은 지형을 렌더링하고 각 거울에 맞게 서로 다른 범위를 비춥니다. 지도와 계기판은 주행 경로에 맞춰 갱신됩니다. 속도와 기어, RPM은 콘셉트 연출용 수치입니다.

## 연출

- `src/Story.tsx`에서 노을, 전면 디자인, 주행, 오픈 캐빈, 밤의 장면 전환 및 조작을 관리합니다.
- `src/drive.ts`에서 스크롤 위치에 따라 카메라와 조명을 보간하고 가속 시 휠, 차체, `src/dust.ts`의 흙먼지를 함께 움직입니다. 실제 차량 물리 시뮬레이션이 아닌 연출입니다.
- 사막 노을과 밤 배경은 이 사이트를 위해 생성했습니다. 소리는 `src/sound.ts`의 Web Audio 합성음이며 기본값은 꺼짐입니다.
- `src/rig.ts`에서 공통 차량을 조립합니다. 스토리와 뷰어는 한 번에 하나만 불러옵니다.

## 사진 비교 및 조명

- 앞뒤 타이어의 화면상 지름과 중심 위치를 기준으로 사선 사진의 원근을 근사한 뒤, 전륜 위치, 앞 범퍼 돌출량, 벨트라인과 7슬롯 전면부를 조정했습니다. 사진의 원근과 자세로 인해 실측 치수와 차이가 있습니다.
- 뷰어의 야외 반사광은 [Dry Cracked Lake](https://polyhaven.com/a/dry_cracked_lake) (Dimitrios Savva, Jarod Guest, Poly Haven, CC0)와 가상 스튜디오 조명을 혼합합니다.
- 로컬 내보내기: 최초 모델은 `exports/scrambler-srt.glb`, 수정본은 `exports/scrambler-srt-v2.glb`입니다.

## 모델

`src/model`에서 차체, 전후면, 실내, 섀시와 바퀴를 조립합니다. 단위는 미터, 위는 +Y, 차량 앞쪽은 -X입니다. `src/studio.ts`에서 조명, 카메라와 가동부를 제어합니다.

우측 상단 다운로드 버튼은 현재 색상과 부품 자세를 GLB로 저장합니다. 카메라, 스튜디오 조명, 바닥 그림자 및 동작 로직은 포함되지 않습니다. 다른 뷰어에서 볼 때는 환경 조명을 설정하세요. 로컬 기본 모델 및 미리보기는 `exports/`에 보관하며 버전 관리 대상에서 제외합니다.

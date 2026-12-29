# 환승판

출발역의 실시간 열차와, 도착역에서 갈아탈 버스·열차를 한 화면에 보여 주는 Google Apps Script 웹앱.
API 키와 내 경로는 내 Google 계정에만 저장된다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `Code.gs` | 서버: 서울시 지하철 실시간 도착정보, 경기도 버스 도착정보 호출 |
| `Index.html` | 화면 |
| `Config.gs` | 내 경로 (저장소에 올리지 않음) |

`Config.gs` 모양:

```js
var CONFIG = {
  stopKeyword: '○○역',
  routes: [{
    id: 'home', label: '집으로',
    from: '출발역', to: '도착역', subwayId: '1003', lineName: '3호선', toward: '다음역',
    rideMinutes: 10, walkMinutes: 5,
    after: { type: 'bus' } // 또는 { type: 'train', subwayId: '1032', name: 'GTX-A', toward: '' }
  }]
};
```

## 설치

1. 키 발급
   - [서울 열린데이터광장](https://data.seoul.go.kr/dataList/OA-12764/F/1/datasetView.do): 지하철 실시간 도착정보 인증키
   - [공공데이터포털](https://www.data.go.kr): "경기도 버스도착정보 조회", "경기도 정류소 조회" 활용신청 후 일반 인증키
2. [script.google.com](https://script.google.com)에서 새 프로젝트를 만들고 `Code.gs`, `Config.gs`, `Index`(HTML 파일)를 붙여 넣는다.
3. 프로젝트 설정 > 스크립트 속성에 `SEOUL_KEY`, `BUS_KEY`를 추가한다.
4. 편집기에서 `selfTest`를 한 번 실행해 권한을 승인하고 실행 로그를 확인한다.
5. 배포 > 새 배포 > 웹 앱. 실행 계정은 "나", 액세스 권한은 "나만".
6. 배포 주소를 휴대폰에서 열고, 집 방향 탭에서 "정류장 고르기"와 "문 번호 입력"을 한 번 해 둔다.

## 한계

- 일부 구간은 남은 초가 오지 않아 "몇 번째 전역" 문구로 어림하고 `어림`이라고 표시한다.
- 지하철 API의 하루 호출 한도가 있어, 손대지 않으면 10분 뒤 자동 갱신을 멈춘다.
- 내릴 문 번호는 직접 입력한 값이다.

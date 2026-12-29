# 환승판

문 앞에서 문 앞까지 버스·지하철·GTX를 이어서 탈 차와 도착 시각을 보여 주는 Google Apps Script 웹앱.
API 키와 내 경로는 내 Google 계정에만 저장된다.

## 파일

| 파일 | 내용 |
| --- | --- |
| `Code.gs` | 서버: 서울시 지하철 도착정보와 열차 위치, 경기도 버스 도착정보 호출 |
| `Index.html` | 화면 |
| `Config.gs` | 내 경로 (저장소에 올리지 않음) |

`Config.gs` 모양:

```js
var CONFIG = {
  routes: [{
    id: 'work', label: '출근', end: '도착지', walkAfter: 10,
    legs: [
      { type: 'bus', title: '버스', place: '집', walkBefore: 3, rideMinutes: 10, keyword: '' },
      { type: 'subway', title: '지하철', place: '출발역', goal: '내릴 역',
        from: '출발역', subwayId: '1003', toward: '다음역', skipDest: ['중간 종착역'], walkBefore: 5, rideMinutes: 10 },
      // 도착정보에 없는 노선(GTX-A)은 열차 위치로 어림한다
      { type: 'position', title: 'GTX', place: '환승역', goal: '내릴 역',
        line: 'GTX-A', from: '타는역', toward: '종착역', origin: '그 방향의 첫 역',
        minutesFrom: { '앞 역': 6 }, walkBefore: 7, rideMinutes: 6 }
        // times: { weekday: ['18:02'], weekend: [] } 를 넣으면 시간표를 쓴다
    ]
  }]
};
```

## 설치

1. 키 발급
   - [서울 열린데이터광장](https://data.seoul.go.kr/dataList/OA-12764/F/1/datasetView.do): 지하철 실시간 도착정보 인증키 (열차 위치정보도 같은 키)
   - [공공데이터포털](https://www.data.go.kr): "경기도 버스도착정보 조회", "경기도 정류소 조회" 활용신청 후 일반 인증키
2. [script.google.com](https://script.google.com)에서 새 프로젝트를 만들고 `Code.gs`, `Config.gs`, `Index`(HTML 파일)를 붙여 넣는다.
3. 프로젝트 설정 > 스크립트 속성에 `SEOUL_KEY`, `BUS_KEY`를 추가한다.
4. 편집기에서 `selfTest`를 한 번 실행해 권한을 승인하고 실행 로그를 확인한다.
5. 배포 > 새 배포 > 웹 앱. 실행 계정은 "나", 액세스 권한은 "나만".
6. 배포 주소를 휴대폰에서 열고, 버스 구간의 "정류장·버스"와 내릴 문 번호를 한 번 입력해 둔다.

## 한계

- 열차 위치로 어림한 GTX는 타는 역이 출발역이면 떠나는 시각을 알 수 없다. 시간표를 넣으면 해결된다.
- 일부 구간은 남은 초가 오지 않아 "몇 번째 전역" 문구로 어림하고 `어림`이라고 표시한다.
- 지하철 API의 하루 호출 한도가 있어, 손대지 않으면 10분 뒤 자동 갱신을 멈춘다.
- 내릴 문 번호는 직접 입력한 값이다.

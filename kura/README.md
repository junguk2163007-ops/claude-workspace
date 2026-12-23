# Kura

만화(ZIP·CBZ·폴더)와 동영상을 보는 개인용 웹앱. 설치·빌드 없이 정적 파일만으로 돌아간다.

- 파일은 브라우저의 기기 저장소(IndexedDB)에만 저장된다. 원본은 PC에 따로 둔다.
- 클라우드는 Cloudflare R2(선택). 키는 앱의 설정 화면에서 넣고 그 기기에만 저장한다. 저장소에는 어떤 키도 넣지 않는다.
- 클라우드를 연결하면 넣은 파일이 자동으로 올라간다. 10GB를 넘는 것은 넣기·올리기를 잠근다.
- 터치 화면에서는 뷰어 양옆을 길게 누르면 연속으로 넘어간다. 마우스를 양옆에 대면 화살표가 보이고, 클릭하면 넘어간다.
- 서재는 카드와 목록 중에서 골라 본다(고른 쪽을 기억한다).
- 이름순·용량 큰 순으로 정렬한다. 하나씩, 골라서, 전부 지울 수 있고 이 기기·클라우드 중 어디에서 지울지 고른다.
- 새로 게시할 때는 `js/app.js`의 `VERSION`과 `sw.js`의 `V` 번호를 같이 올린다.

| 파일 | 내용 |
| --- | --- |
| `js/app.js` | 서재, 가져오기, 올리기·내려받기, 사이트 탭 |
| `js/viewer.js` | 만화·동영상 뷰어 |
| `js/cloud.js` | R2 요청 서명과 동기화 |
| `js/zip.js` | ZIP 읽기(부분 읽기 지원)·쓰기 |
| `js/pair.js` | QR로 다른 기기에 클라우드 설정 옮기기 |
| `js/dup.js` | 쪽·장면을 비교해 중복 막기 |
| `js/store.js` | 기기 저장 |

`vendor/`: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)(MIT, 파일 머리말 참고), [jsQR](https://github.com/cozmo/jsQR)(Apache-2.0, `vendor/jsQR.LICENSE.txt`).

`sw.js`의 캐시 이름 `V`는 파일 목록이 바뀌면 올린다.

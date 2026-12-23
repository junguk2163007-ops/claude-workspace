# Poolbox

여러 회사의 S3 호환 무료 저장소(Backblaze B2, Cloudflare R2, Tigris, Filebase)를 한 화면에 모아 쓰는 개인용 파일 앱. 빌드 없이 정적 파일만으로 돌아간다.

- 키는 앱 설정에서 넣고 그 기기에만 저장한다. 저장소에는 어떤 키도 넣지 않는다.
- 회사마다 하나씩만 붙인다. 파일 하나는 한 저장소에 통째로 담고, 올릴 때 남은 공간이 가장 큰 곳을 고른다.
- `files/` 아래는 실제 파일 이름 그대로, 삭제한 것은 `trash/` 아래에 둔다.

| 파일 | 내용 |
| --- | --- |
| `js/s3.js` | 저장소별 주소·서명·목록 |
| `js/app.js` | 화면, 폴더, 올리기·내려받기, 휴지통, 미리보기 |
| `js/pair.js` | QR로 다른 기기 연결 |
| `js/zip.js` | 폴더 내려받기 |
| `setup-b2.ps1` | B2 버킷·접속 허용·키를 한 번에 만드는 PowerShell 명령 |

`vendor/`: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)(MIT), [jsQR](https://github.com/cozmo/jsQR)(Apache-2.0).

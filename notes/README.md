# Simplenote

Simplenote 내보내기(zip)를 그대로 가져와 쓰는 개인 노트 PWA. 아이폰 사파리에서 열고 공유 → 홈 화면에 추가로 설치.

- 노트는 기기(IndexedDB)에 먼저 저장, 인터넷 없이도 동작
- 선택: Firebase(Firestore) 동기화, 이메일 로그인, 본인만 읽고 쓰는 보안 규칙(`firestore.rules`)
- 이 폴더에는 앱 코드만 있고 노트 내용은 없음

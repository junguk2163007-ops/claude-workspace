// 한국 작품 일곱째 묶음 (2027-01): 궁궐·사찰·성곽·마을 건축. 긴 해설은 kr7-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const DOCS = 'https://commons.wikimedia.org/wiki/File:';
  const A = (id, title, en, by, year, where, spec, file, hook) =>
    window.WORKS.push({ id: 'k7-' + id, cat: 'architecture', region: 'kr', pack: 'kr7', title, en, by, year, where, spec, file,
      ref: DOCS + encodeURIComponent(file.replace(/ /g, '_')), hook, story: [], look: [] });

  A('jibokjae', '경복궁 집옥재', 'Jibokjae Hall', '조선 왕실', '1891 이건', '서울 경복궁', '고종의 서재', 'Front view of Jibokjae Hall under blue sky at Gyeongbokgung Palace in Seoul.jpg', '세 채가 나란한 서재');
  A('jiboksky', '집옥재 천장', 'Ceiling of Jibokjae Hall', '조선 왕실', '19세기', '서울 경복궁', '단청한 나무 천장', 'Finely painted wooden ceiling of Jibokjae Hall seen from below at Gyeongbokgung Palace in Seoul.jpg', '올려다보는 그림책');
  A('palujeong', '경복궁 팔우정', 'Palujeong Pavilion', '조선 왕실', '19세기', '서울 경복궁', '팔각 누각', 'Front view of the tower of Jibokjae Hall under blue sky at Gyeongbokgung Palace in Seoul.jpg', '여덟 모의 서고');
  A('geunjeongin', '근정전 안', 'Interior of Geunjeongjeon', '조선 왕실', '1867 중건', '서울 경복궁', '정전 내부', 'Interior view of the Geunjeongjeon Hall at Gyeongbokgung Palace in Seoul.jpg', '붉은 기둥 끝의 어좌');
  A('heungnye', '경복궁 흥례문', 'Heungnyemun Gate', '조선 왕실', '2001 복원', '서울 경복궁', '궁의 중문', 'Front view of Heungnyemun Gate in Gyeongbokgung Palace Seoul South Korea.jpg', '넓은 마당 끝의 문');
  A('jangdok', '경복궁 장고', 'Jangdokdae, Gyeongbokgung', '조선 왕실', '복원', '서울 경복궁', '장독대', 'Jangdokdae Gyeongbokgung.JPG', '궁궐의 장맛');
  A('gangnyeong', '경복궁 강녕전', 'Gangnyeongjeon', '조선 왕실', '1995 복원', '서울 경복궁', '왕의 침전', 'Seoul Gangnyeongjeon 01.jpg', '용마루 없는 지붕');
  A('huijeong', '창덕궁 희정당', 'Huijeongdang Hall', '조선 왕실', '1920 재건', '서울 창덕궁', '편전 내부', 'Huijeongdang Hall interior through open doors at Changdeokgung Palace in Seoul.jpg', '문 너머의 샹들리에');
  A('banya', '불국사 반야연지', 'Banya Yeonji Pond', '신라 사찰', '통일신라 · 근래 정비', '경북 경주', '연못과 돌다리', 'Banya yeonji pond water reflection of bridge and trees under blue sky at Bulguksa Gyeongju South Korea.jpg', '물에 비친 숲');
  A('burimun', '범어사 불이문', 'Burimun Gate, Beomeosa', '범어사', '조선 후기', '부산 금정산', '사찰의 문', 'Burimun gate and pine under blue sky at Beomeosa temple in Busan, South Korea.jpg', '둘이 아닌 문');
  A('beomeodae', '범어사 대웅전', 'Daeungjeon, Beomeosa', '범어사', '조선 중기 재건', '부산 금정산', '사찰의 본당', 'Front exterior view of Beomeosa temple with three stairs and blue sky in Busan South Korea.jpg', '세 갈래 계단 위');
  A('sinheung', '신흥사 극락보전', 'Geungnakbojeon, Sinheungsa', '신흥사', '조선 후기', '강원 설악산', '아미타불의 법당', 'Seoraksan National Park Korea 20.jpg', '설악 아래 푸른 기와');
  A('tongdomun', '통도사 설법전 문살', 'Doors of Seolbeopjeon, Tongdosa', '통도사', '646 사찰 창건', '경남 양산', '격자 문', 'Seolbeopjeon Hall 01.jpg', '옥빛 문살');
  A('hongryeon', '낙산사 홍련암', 'Hongryeonam, Naksansa', '낙산사', '조선 후기', '강원 양양', '바닷가 암자', 'Hongryeonam 03.jpg', '벼랑 끝의 기도처');
  A('danggan', '부석사 당간지주', 'Flagpole Supports, Buseoksa', '신라 장인', '통일신라', '경북 영주', '돌기둥 한 쌍', 'Dangganjiju at Buseoksa.jpg', '깃발을 기다리는 돌');
  A('myeongjeong', '창경궁 명정전', 'Myeongjeongjeon, Changgyeonggung', '조선 왕실', '1616 중건', '서울 창경궁', '궁의 정전', 'Myeongjeongjeon seen through the wooden Gate Hyehwamun at Changgyeonggung Palace in Seoul.jpg', '붉은 문틀 속의 정전');
  A('buseoktap', '부석사 삼층석탑', 'Three-story Pagoda, Buseoksa', '신라 장인', '통일신라', '경북 영주', '석탑', 'Three-story stone pagoda at Buseoksa.jpg', '숲 앞의 세 층');
  A('tapgok', '경주 남산 탑곡 마애보살', 'Rock-carved Bodhisattva, Tapgok', '신라 장인', '7~8세기', '경북 경주 남산', '바위에 새긴 상', 'Rock-carved Bodhisattva in Tapgok Valley 01.jpg', '바위 속에서 떠오르는 얼굴');
  A('bongeun', '봉은사 대웅전', 'Daeungjeon, Bongeunsa', '봉은사', '근래 재건', '서울 강남', '도심 사찰', 'Bongeunsa Seoul 8.jpg', '빌딩 숲 속의 절');
  A('japsang', '종묘의 잡상', 'Roof Figures, Jongmyo', '조선 왕실', '조선', '서울 종로', '지붕 장식', 'Jongmyo Shrine 02.jpg', '지붕 위의 파수꾼');
  A('jongpond', '종묘의 연못', 'Pond at Jongmyo', '조선 왕실', '조선', '서울 종로', '사당 숲의 연못', 'Jongmyo Shrine 03.jpg', '제례 전의 고요');
  A('yeongnyeong', '종묘 영녕전', 'Yeongnyeongjeon, Jongmyo', '조선 왕실', '1421 창건 · 1608 재건', '서울 종로', '별묘', 'Yeongnyeongjeon 01.jpg', '길게 누운 붉은 기둥');
  A('yeongroof', '영녕전 지붕', 'Roof of Yeongnyeongjeon', '조선 왕실', '1608 재건', '서울 종로', '기와와 잡상', 'Yeongnyeongjeon 07.jpg', '지붕선을 걷는 상들');
  A('hwawall', '수원 화성 성곽', 'Walls of Hwaseong Fortress', '정조 때 축성', '1794–1796', '경기 수원', '성벽', 'Hwaseong Fortress 01.jpg', '언덕을 넘는 성벽');
  A('poru', '수원 화성 동북포루', 'Northeast Guard Pavilion, Hwaseong', '정조 때 축성', '1794–1796', '경기 수원', '성 위의 누각', 'Dongbuk (Northeastern Guard Pavilion).jpg', '얼굴을 그린 판문');
  A('dongjang', '수원 화성 동장대', 'East Command Post, Hwaseong', '정조 때 축성', '1795', '경기 수원', '군사 지휘소', 'Dongjangdae (East Command Post) 02.jpg', '훈련장의 큰 지붕');
  A('nodae', '수원 화성 동북노대', 'Northeast Crossbow Platform, Hwaseong', '정조 때 축성', '1794–1796', '경기 수원', '쇠뇌를 쏘는 대', 'Dongbuk Nodae (North-East Crossbow Platform).jpg', '벽돌의 각진 힘');
  A('changryong', '수원 화성 창룡문', 'Changnyongmun Gate, Hwaseong', '정조 때 축성', '1795 · 복원', '경기 수원', '화성 동문', 'Changnyongmun (East Gate) 01.jpg', '동쪽 푸른 용의 문');
  A('hwahong', '수원 화성 화홍문', 'Hwahongmun Gate, Hwaseong', '정조 때 축성', '1794–1796', '경기 수원', '북쪽 수문', 'Hwahongmun 02.jpg', '일곱 홍예의 물길');
  A('taegeuk', '동북공심돈의 태극문', 'Door of the Observation Tower, Hwaseong', '정조 때 축성', '1796', '경기 수원', '망루 출입문', 'Dongbuk Gongsimdon (North-East Observation Tower) 04.jpg', '붉은 문 위의 태극');
  A('gongsim', '수원 화성 동북공심돈', 'Northeast Observation Tower, Hwaseong', '정조 때 축성', '1796', '경기 수원', '속이 빈 망루', 'Dongbuk Gongsimdon (North-East Observation Tower) 03.jpg', '소라처럼 오르는 탑');
  A('nangmin', '낙안읍성 낙민루', 'Nangmillu Pavilion', '낙안읍성', '조선 · 복원', '전남 순천', '읍성의 누각', 'Nangmillu Pavilion.jpg', '붉은 난간의 누마루');
  A('bukchon', '북촌 한옥 골목', 'Bukchon Hanok Village', '서울의 주거지', '20세기 전반', '서울 종로', '골목 풍경', 'Bukchon-ro 11-gil street with hanok houses at sunrise in Bukchon Hanok Village Seoul.jpg', '아침 빛이 드는 골목');
  A('bukgate', '북촌의 대문', 'A Gate in Bukchon', '서울의 주거지', '20세기 이후', '서울 종로', '한옥 대문', 'Bukchon Hanok Village 03.jpg', '나무 대문과 꽃담');
  A('wolseong', '경주 월성 일대의 노을', 'Sunset over Gyeongju', '신라의 도읍', '고대 유적', '경북 경주', '유적 경관', 'Sunset over the Tumuli Park in Gyeongju Historic Site Wolseong District South Korea.jpg', '천 년 터의 저녁');
  A('woljeong', '경주 월정교', 'Woljeonggyo Bridge', '신라 · 현대 복원', '760 창건 · 2018 복원', '경북 경주', '지붕 있는 다리', 'Woljeonggyo Bridge and stone steps on the bank at golden hour in Gyeongju South Korea.jpg', '강을 건너는 긴 집');
  A('hahoe', '안동 하회마을', 'Hahoe Folk Village', '풍산 류씨 마을', '조선', '경북 안동', '집성촌 전경', 'Hahoe Folk Village 03.jpg', '강이 감싼 마을');
  A('hahoepine', '하회마을의 소나무', 'Pine in Hahoe Village', '풍산 류씨 마을', '조선', '경북 안동', '마을 풍경', 'Hahoe Folk Village 04.jpg', '마당의 소나무 한 그루');
  A('chunghyo', '하회 충효당', 'Chunghyodang House', '류성룡 종가', '17세기', '경북 안동', '종택', 'Chunghyo Residence.jpg', '긴 행랑의 흙벽');
  A('choga', '하회마을 초가', 'Thatched House, Hahoe', '마을 사람들', '조선 양식', '경북 안동', '초가집', 'Hahoe Folk Village 06.jpg', '둥근 지붕의 온기');
  A('gongbuk', '진주성 공북문', 'Gongbukmun Gate, Jinjuseong', '진주성', '2000년대 복원', '경남 진주', '성의 북문', 'Jinjuseong Fortress 02 - Gongbukmun Gate.jpg', '남강의 성을 여는 문');
})();

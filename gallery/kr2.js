// 한국 작품 둘째 묶음 (2027-01). 긴 해설은 kr2-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const MET = 'https://www.metmuseum.org/art/collection/search/';
  const HW = 'https://itwiki.kr/w/%ED%98%9C%EC%9B%90_%EC%A0%84%EC%8B%A0%EC%B2%A9';
  const DW = 'https://itwiki.kr/w/%EB%8B%A8%EC%9B%90_%ED%92%8D%EC%86%8D%EB%8F%84%EC%B2%A9';
  const NY = '미국 메트로폴리탄 미술관';
  const add = (cat, id, title, en, by, year, where, spec, file, ref, hook) =>
    window.WORKS.push({ id, cat, region: 'kr', pack: 'kr2', title, en, by, year, where, spec, file, ref, hook, story: [], look: [] });
  const P = (...a) => add('painting', ...a), R = (...a) => add('relic', ...a), D = (...a) => add('design', ...a);
  const hye = (id, title, en, file, hook) => P(id, title, en, '신윤복', '18세기 말~19세기 초', '간송미술관 (혜원전신첩)', '종이에 채색 · 화첩', file, HW, hook);
  const dan = (id, title, en, file, hook) => P(id, title, en, '김홍도', '18세기 후반', '국립중앙박물관 (단원풍속도첩)', '종이에 옅은 채색 · 화첩', file, DW, hook);

  dan('dan-nongal', '논갈이', 'Ploughing', '논갈이.jpg', '두 마리 소가 여는 봄');
  dan('dan-gonu', '고누놀이', 'Playing gonu', '고누놀이.jpg', '지게를 벗어 놓고 한 판');
  dan('dan-nadeuri', '나들이', 'On the road', '나들이.jpg', '길에서 스치는 눈길');
  dan('dan-giwa', '기와이기', 'Roofing', '기와이기.jpg', '던지고 받는 집짓기');
  dan('dan-narut', '나룻배', 'Ferry boats', '나룻배.jpg', '강 위에 모인 한 세상');
  dan('dan-siju', '시주', 'Asking for alms', '시주.jpg', '길가에서 두드리는 북');
  dan('dan-hwal', '활쏘기', 'Archery lesson', '활쏘기.jpg', '팔꿈치를 고쳐 주는 스승');
  dan('dan-dambae', '담배썰기', 'Cutting tobacco', '담배썰기.jpg', '한여름 가게의 풍경');
  dan('dan-haengsang', '행상', 'Peddlers', '행상.jpg', '짐을 지고 나서는 길');

  hye('hye-imha', '임하투호', '林下投壺', 'Hyewon-Imhatuho.jpg', '숲 아래의 화살 던지기');
  hye('hye-ssangryuk', '쌍육삼매', '雙六三昧', 'Hyewon-Ssangryuksammae.jpg', '주사위에 빠진 한낮');
  hye('hye-hongru', '홍루대주', '紅樓待酒', 'Hyewon-Hongrudaeju.jpg', '술을 기다리는 시간');
  hye('hye-jusa', '주사거배', '酒肆擧盃', 'Hyewon-Jusageobae.jpg', '선술집의 한 잔');
  hye('hye-chunsaek', '춘색만원', '春色滿園', 'Hyewon-Chunsaekmanwon.jpg', '봄빛 가득한 뜰에서');
  hye('hye-hyugi', '휴기답풍', '携妓踏楓', 'Hyewon-Hyugidappung.jpg', '단풍길의 가마 행렬');
  hye('hye-nosang', '노상탁발', '路上托鉢', 'Hyewon-Nosangtakbal.jpg', '길 위의 북소리');
  hye('hye-munjong', '문종심사', '聞鍾尋寺', 'Hyewon-Munjongsimsa.jpg', '종소리를 따라 절로');
  hye('hye-jeongbyeon', '정변야화', '井邊夜話', 'Hyewon-Jeongbyeonyahwa.jpg', '우물가의 밤 이야기');
  hye('hye-nojung', '노중상봉', '路中相逢', 'Hyewon-Nojungsangbong.jpg', '길에서 마주친 두 쌍');
  hye('hye-gyebyeon', '계변가화', '溪邊佳話', 'Hyewon-Gyebyeongahwa.jpg', '빨래터를 지나는 사내');
  hye('hye-munyeo', '무녀신무', '巫女神舞', 'Hyewon-Munyeosinmu.jpg', '부채 끝에서 도는 굿판');
  hye('hye-yageum', '야금모행', '夜禁冒行', 'Hyewon-Yageummohaeng.jpg', '통금을 어긴 밤길');
  hye('hye-cheongru', '청루소일', '靑樓消日', 'Hyewon-Cheongrusoil.jpg', '기방의 느린 하루');
  hye('hye-napryang', '납량만흥', '納凉漫興', 'Hyewon-Napryangmanheung.jpg', '더위를 식히는 춤');

  P('gyujanggak', '규장각도', '奎章閣圖', '김홍도', '1776', '국립중앙박물관', '비단에 채색', '규장각도, 김홍도.jpg', 'https://www.museum.go.kr/site/main/relic/search/view?relicId=2665', '새 임금이 지은 책의 집');
  P('goryeo-amita', '아미타삼존도', '阿彌陀三尊圖', '고려의 화승', '13세기 무렵', NY, '비단에 채색과 금 · 114.9×59.1cm', '아미타삼존도 고려-阿彌陀三尊圖 高麗-Amitabha triad MET DT5218.jpg', MET + '39882', '금빛으로 앉은 서방의 부처');
  P('goryeo-amita-jijang', '아미타불과 지장보살', '阿彌陀佛・地藏菩薩圖', '고려의 화승', '14세기 전반', NY, '비단에 채색 · 94.6×55.6cm', '아미타불과 지장보살도- 고려-阿彌陀佛・地藏菩薩圖-高麗-Amitabha and Kshitigarba MET DT202809.jpg', MET + '39881', '두 분이 나란히 선 화폭');
  P('beophwa', '감지 금니 법화경', '妙法蓮華經 寫經', '고려의 사경승', '1340년 무렵', NY, '감색 종이에 금·은 · 절첩본', '법화경변상도 고려-妙法蓮華經卷第二變相圖 高麗-Illustrated Manuscript of the Lotus Sutra MET DP270192.jpg', MET + '36451', '남색 종이에 금으로 쓴 경전');
  P('seokga-samjon', '석가삼존도', '釋迦三尊圖', '조선의 화승', '1565', NY, '비단에 채색과 금 · 60.5×32cm', '석가삼존도 조선-釋迦三尊圖 朝鮮-Shakyamuni triad MET DP355788.jpg', MET + '74813', '어두운 비단 위의 금선');
  P('sinjung', '신중도', '神衆圖', '조선의 화승', '16세기 후반', NY, '삼베에 채색 · 215.9×221cm', '범천왕을 중심으로 한 신중도 조선-神衆圖 朝鮮-Brahma with attendants and musicians MET DT5233.jpg', MET + '39887', '법을 지키는 하늘의 무리');
  P('amita-hoe', '아미타 극락회도 초본', '阿彌陀極樂會圖', '조선의 화승', '18세기 말~19세기 초', NY, '종이에 먹 · 151.1×151.1cm', '극락에서 설법하는 아미타불-조선-阿彌陀極樂會圖 朝鮮-Amitabha Buddha’s assembly in the Western Paradise MET DP253266.jpg', MET + '76764', '채색하기 전의 밑그림');
  P('pyeongsa', '평사낙안도', '平沙落雁圖', '조선의 화가', '15세기 말~16세기 초', NY, '비단에 먹 · 126.4×48.9cm', '모래밭에 내려앉는 기러기 조선-平沙落雁圖 朝鮮-Wild geese descending to sandbar MET DT6930.jpg', MET + '39888', '저녁 모래밭의 기러기');
  P('maehwa', '이유원의 매화', '梅花圖', '이유원', '1888', NY, '종이에 먹 · 147.5×94.5cm', '이유원, 매화도 조선-李裕元 梅花圖 朝鮮-Plum Branch MET DP109335.jpg', MET + '40445', '늙은 가지에 핀 꽃');

  D('baekja-jar', '백자 항아리', '白磁壺', '조선의 사기장', '19세기 전반', NY, '백자 · 높이 22.9cm', '백자 항아리 조선-白磁壺 朝鮮-Jar MET DP323766.jpg', MET + '57517', '푸른 기가 도는 흰 항아리');
  D('baekja-bottle', '백자 병', '白磁甁', '조선의 사기장', '19세기 전반', NY, '백자 · 높이 33.8cm', '백자 병 조선-白磁甁 朝鮮-Bottle MET DP253556.jpg', MET + '74243', '선 하나로 끝낸 모양');
  D('baekja-square', '백자 사각병', '白磁四角形甁', '조선의 사기장', '19세기 전반', NY, '백자 · 높이 17.8cm', '백자 사각형 병 조선-白磁四角形甁 朝鮮-Square bottle MET DP109334.jpg', MET + '42310', '각을 세운 흰 병');
  D('heukyu', '흑유 편병', '黑釉扁甁', '조선의 사기장', '15세기 말~16세기 초', NY, '흑유 도기 · 높이 23.5cm', '흑유 납작병 조선-黑釉扁甁 朝鮮-Flask-shaped bottle MET DP107116.jpg', MET + '72324', '검게 빛나는 납작한 병');
  D('hwan-yeonjeok', '백자 고리모양 연적', '白磁環形硯滴', '조선의 사기장', '19세기', NY, '백자 · 지름 9.5cm', '백자 고리 모양 연적 조선-白磁環形硯滴 朝鮮-Ring-shaped water dropper MET DP257885.jpg', MET + '72620', '책상 위의 작은 고리');
  D('donghwa-podo', '백자 동화 포도무늬 항아리', '白磁銅畫葡萄文壺', '조선의 사기장', '18세기 중엽', NY, '백자 동화 · 높이 25.6cm', '백자 동화 포도 무늬 항아리 조선-白磁銅畫葡萄文壺 朝鮮-Jar with grapevine decoration MET DP231908.jpg', MET + '39885', '붉은 덩굴이 감긴 흰 배');
  D('tugak-pil', '백자 투각 연꽃 필통', '白磁透刻蓮花文筆筒', '조선의 사기장', '19세기 중엽', NY, '백자 투각 · 높이 13.3cm', '백자 투각 연꽃 무늬 필통 조선-白磁透刻蓮花文筆筒 朝鮮-Brush holder with lotus decoration MET DP105143.jpg', MET + '42311', '뚫어 새긴 연꽃');
  D('cheonghwa-chochung', '청화백자 꽃과 곤충 항아리', '白磁靑畫花蟲文壺', '조선의 사기장', '18세기 중엽', NY, '청화백자 · 높이 34.3cm', '백자 청화 꽃 곤충 무늬 항아리 조선-白磁靑畫花蟲文壺 朝鮮-Jar decorated with flowers and insects MET DP134945.jpg', MET + '72738', '흰 여백에 날아든 벌레');
  D('moran-hangari', '청화·동화 모란 항아리', '白磁靑畫銅畫牡丹文壺', '조선의 사기장', '19세기 후반', NY, '백자 청화·동화 · 높이 38.1cm', '백자 청화 동화 모란 무늬 항아리 조선 -白磁靑畫銅畫牡丹文壺 朝鮮-Large jar with peony decoration MET DP109337.jpg', MET + '42313', '푸른 잎과 붉은 꽃');
  D('palgak', '청화백자 매화 대나무 팔각 항아리', '白磁靑畫梅竹文八角壺', '조선의 사기장', '18세기 말~19세기 초', NY, '청화백자 · 높이 11.7cm', '백자 청화 매화 대나무 무늬 팔각 항아리-조선-白磁靑畫 梅竹文八角壺 朝鮮-Faceted jar decorated with plum blossoms and bamboo MET DP257923.jpg', MET + '72737', '여덟 면의 작은 정원');
  D('buncheong-moran', '분청사기 박지 모란 항아리', '粉靑沙器剝地牡丹文壺', '조선의 사기장', '15세기 후반', NY, '분청사기 박지 · 높이 38.1cm', '분청사기 박지 모란 무늬 항아리 조선-粉靑沙器剝地牡丹文壺 朝鮮-Large jar with peony decoration MET DP102312.jpg', MET + '42309', '긁어내어 피운 모란');
  D('najeon-seoryu', '나전 모란넝쿨 서류상자', '螺鈿漆牡丹唐草文書類箱子', '조선의 나전장', '18세기', NY, '옻칠에 자개 · 길이 56.8cm', '나전 칠 모란 넝쿨 무늬 서류상자 조선-螺鈿漆牡丹唐草文書類箱子 朝鮮-Stationery box decorated with peony scrolls MET DP255499.jpg', MET + '40527', '상자를 덮은 빛의 넝쿨');
  D('najeon-ban', '나전 넝쿨무늬 꽃모양 쟁반', '螺鈿漆唐草文菱花形盤', '조선의 나전장', '15~16세기', NY, '옻칠에 자개 · 길이 44.1cm', '나전 칠 넝쿨 무늬 꽃 모양 반 조선-螺鈿漆唐草文菱花形盤 朝鮮-Ogival tray with decoration of floral scroll MET DP704079.jpg', MET + '40500', '검은 쟁반의 자개 넝쿨');
  D('goryeo-pyoju', '고려 표주박 모양 병', '瓢形甁', '고려의 도공', '12세기 초', NY, '도기 · 높이 41.6cm', '표주박 모양 병 고려-瓢形甁 高麗-Gourd-shaped bottle MET DT4134.jpg', MET + '39521', '유약이 절로 앉은 병');
  D('cheolhwa-yeon', '청자 철화 연꽃 매병', '靑磁鐵畫蓮花文梅甁', '고려의 도공', '11세기', NY, '청자 철화 · 높이 26.7cm', '청자 철화 연꽃 무늬 매병 고려-靑磁鐵畫蓮花文梅甁 高麗-Maebyeong with lotus decoration MET DP341420.jpg', MET + '42305', '검은 붓으로 핀 연꽃');
  D('unhak-maebyeong2', '청자 상감 운학 작은 매병', '靑磁象嵌雲鶴文梅甁', '고려의 도공', '12세기 후반', NY, '청자 상감 · 높이 33.7cm', '청자 상감 구름 학 무늬 매병 고려-靑磁象嵌雲鶴文梅甁 高麗-Maebyeong decorated with cranes and clouds MET DP240199.jpg', MET + '42301', '구름 사이의 학');
  D('moran-eo', '청자 상감 꽃무늬 대접', '靑磁象嵌牡丹魚文大楪', '고려의 도공', '12세기 후반', NY, '청자 상감 · 지름 17.8cm', '청자 상감 모란 물고기 무늬 대접 고려-靑磁象嵌牡丹魚文大楪 高麗-Bowl with decoration of fish MET DP253572.jpg', MET + '51358', '바깥에 박아 넣은 꽃 한 송이');
  D('yong-geoul', '고려 두 마리 용 거울', '銅製雙龍文圓形鏡', '고려의 장인', '11~12세기', NY, '청동 · 지름 26.7cm', '동제 두 마리 용 무늬 거울 고려-銅製雙龍文圓形鏡 高麗-Mirror decorated with dragons MET DP100670.jpg', MET + '49618', '뒷면에 도는 두 마리 용');

  R('geumdong-small', '통일신라 금동여래 작은 입상', '金銅如來立像', '통일신라의 장인', '8세기', NY, '금동 · 높이 17.1cm', '금동여래입상 통일신라 -金銅如來立像 統一新羅-Standing Buddha MET DP253260.jpg', MET + '51304', '손바닥만 한 부처');
  R('silla-jangyeong', '신라 긴목 항아리', '長頸壺', '신라의 도공', '5세기 중엽', NY, '도기 · 높이 33cm', '장경호 삼국 (신라)-長頸壺 三國 (新羅)-Footed Jar MET DP252971.jpg', MET + '39506', '굽다리 위의 긴 목');
  R('silla-gobae', '신라 뚜껑 굽다리접시', '有蓋高杯', '신라의 도공', '5~6세기', NY, '도기 · 높이 23.5cm', '뚜껑 있는 굽다리 접시 신라-有蓋高杯 新羅-Pedestal dish with cover MET DP100692.jpg', MET + '39502', '구멍 뚫린 높은 받침');
})();

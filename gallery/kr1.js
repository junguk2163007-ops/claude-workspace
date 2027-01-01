// 한국 작품 첫 묶음 (2027-01). 긴 해설은 kr1-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const MET = 'https://www.metmuseum.org/art/collection/search/';
  const HW = 'https://itwiki.kr/w/%ED%98%9C%EC%9B%90_%EC%A0%84%EC%8B%A0%EC%B2%A9';
  const DW = 'https://itwiki.kr/w/%EB%8B%A8%EC%9B%90_%ED%92%8D%EC%86%8D%EB%8F%84%EC%B2%A9';
  const add = (cat, id, title, en, by, year, where, spec, file, ref, hook) =>
    window.WORKS.push({ id, cat, region: 'kr', pack: 'kr1', title, en, by, year, where, spec, file, ref, hook, story: [], look: [] });
  const P = (...a) => add('painting', ...a), R = (...a) => add('relic', ...a), D = (...a) => add('design', ...a), A = (...a) => add('architecture', ...a);
  const hye = (id, title, en, file, hook) => P(id, title, en, '신윤복', '18세기 말~19세기 초', '간송미술관 (혜원전신첩)', '종이에 채색 · 화첩', file, HW, hook);
  const dan = (id, title, en, file, hook) => P(id, title, en, '김홍도', '18세기 후반', '국립중앙박물관 (단원풍속도첩)', '종이에 옅은 채색 · 화첩', file, DW, hook);

  hye('hye-wolha', '월하정인', '月下情人', 'Hyewon-Wolha.jeongin-3.jpg', '초승달 아래, 두 사람만 아는 밤');
  hye('hye-dano', '단오풍정', '端午風情', 'Hyewon-Danopungjeong.jpg', '단옷날 개울가의 소란');
  hye('hye-geommu', '쌍검대무', '雙劍對舞', 'Hyewon-Ssanggeomdaemu.jpg', '칼끝에 걸린 음악');
  hye('hye-juyu', '주유청강', '舟遊淸江', 'Hyewon-Juyucheonggang.jpg', '맑은 강 위의 하루');
  hye('hye-yeonso', '연소답청', '年少踏靑', 'Hyewon-Yeonsodapcheong.jpg', '도련님이 말고삐를 잡은 봄날');
  hye('hye-wolya', '월야밀회', '月夜密會', 'Hyewon-Wolyamilhoe.jpg', '담 모퉁이의 비밀을 지켜보는 눈');
  hye('hye-cheonggeum', '청금상련', '聽琴賞蓮', 'Hyewon-Cheonggeumsangryeon.jpg', '연꽃을 보며 듣는 소리');
  hye('hye-sangchun', '상춘야흥', '賞春野興', 'Hyewon-Sangchunyaheung.jpg', '진달래 아래의 작은 음악회');

  dan('dan-seodang', '서당', 'Village school', 'Danwon Seodang.jpg', '우는 아이와 웃음을 참는 아이들');
  dan('dan-ssireum', '씨름', 'Ssireum wrestling', 'Danwon Ssireum.jpg', '넘어가기 바로 전의 한순간');
  dan('dan-mudong', '무동', 'Dancing boy', 'Danwon Mudong.jpg', '그림에서 장단이 들립니다');
  dan('dan-tajak', '벼타작', 'Threshing', 'Danwon Byeotajak.jpg', '땀 흘리는 사람과 누워 있는 사람');
  dan('dan-ppallae', '빨래터', 'Washing place', '빨래터.jpg', '바위 뒤에 숨은 부채');
  dan('dan-umul', '우물가', 'At the well', '우물가.jpg', '물 한 바가지와 돌린 고개');
  dan('dan-jumak', '주막', 'Tavern', '주막.jpg', '길 위의 한 끼');
  dan('dan-daejang', '대장간', 'Blacksmith', '대장간.jpg', '쇠가 식기 전에');

  P('songha', '송하맹호도', '松下猛虎圖', '김홍도 (소나무 강세황 전)', '18세기 후반', '삼성미술관 리움', '비단에 채색 · 90.4×43.8cm', 'Songhamaenghodo.jpg', 'https://brunch.co.kr/@miro0912/222', '털 한 올까지 살아 있는 호랑이');
  P('masang', '마상청앵도', '馬上聽鶯圖', '김홍도', '18세기 후반', '간송미술관', '종이에 옅은 채색', '김홍도필 마상청앵도.jpg', 'https://brunch.co.kr/@cache999/825', '꾀꼬리 소리에 말을 멈추다');
  P('jusang', '주상관매도', '舟上觀梅圖', '김홍도', '18세기 말~19세기 초', '개인 소장', '종이에 옅은 채색', '주상관매도.jpg', 'https://brunch.co.kr/@cache999/825', '안개 속의 매화');
  P('sehan', '세한도', '歲寒圖', '김정희', '1844', '국립중앙박물관', '종이에 수묵', 'Sehando.jpg', 'https://encykorea.aks.ac.kr/Article/E0038956', '추워진 뒤에야 알게 되는 것');
  P('suwol', '수월관음도', '水月觀音圖', '고려의 화승', '14세기 전반', '미국 메트로폴리탄 미술관', '비단에 채색 · 114.5×55.6cm', '수월관음도 고려-水月觀音圖 高麗-Water-moon Avalokiteshvara MET h1 14.76.6.jpg', MET + '36029', '달빛 같은 베일');
  P('jijang', '지장보살도', '地藏菩薩圖', '고려의 화승', '14세기 전반', '미국 메트로폴리탄 미술관', '비단에 채색과 금 · 84.5×36.8cm', '지장보살도 고려-地藏菩薩圖 高麗-Kshitigarbha MET DT5212.jpg', MET + '39883', '지옥이 빌 때까지');
  P('chae-seonbi', '채용신의 선비 초상', 'Portrait of a scholar', '채용신', '1924', '미국 메트로폴리탄 미술관', '비단에 채색 · 96.8×53.7cm', '석지 채용신 학자 초상-石芝 蔡龍臣 學者肖像-Portrait of a scholar MET DP324686.jpg', MET + '77916', '얼굴에 빛과 그늘이 들다');
  P('yijeong', '이정의 대나무', '墨竹圖', '이정', '17세기 초', '미국 메트로폴리탄 미술관', '비단에 먹 · 115.6×53.3cm', '탄은 이정- 대나무- 조선-灘隱 李霆-墨竹圖-朝鮮-Bamboo in the wind MET DP355790.jpg', MET + '50486', '바람을 견디는 댓잎');
  P('yundongseom', '윤동섬 초상', 'Portrait of Yun Dongseom', '작자 미상', '1790~1805년 무렵', '미국 메트로폴리탄 미술관', '비단에 채색 · 133×77.2cm', '윤동섬 초상 조선-尹東暹肖像 朝鮮-Portrait of Yun Dongseom (1710–1795) MET DP341221.jpg', MET + '656430', '꾸미지 않은 늙은 얼굴');

  R('goldcrown', '신라 금관', 'Gold crown of Silla', '신라의 금속 장인', '5~6세기', '국립중앙박물관', '금 · 곱은옥', 'Gold Crown of Silla Kingdom 03c.jpg', 'https://encykorea.aks.ac.kr/Article/E0002916', '움직일 때마다 떨리는 금빛');
  R('wood-bosal', '목조 보살좌상', 'Seated bodhisattva', '조선의 조각승', '17세기 중반', '미국 메트로폴리탄 미술관', '나무에 금칠 · 높이 51.4cm', '목조 보살 좌상-조선-木造菩薩坐像 朝鮮-Seated bodhisattva (left attendant of a triad) MET DP358652.jpg', MET + '72485', '부처 곁을 지키던 얼굴');
  R('jeongbyeong', '고려 동제 정병', 'Kundika', '고려의 금속 장인', '고려', '미국 메트로폴리탄 미술관', '청동 · 높이 34.2cm', '동제 정병 고려-銅製淨甁 高麗-Water bottle (Kundika) MET DP100708.jpg', MET + '50446', '맑은 물을 담는 선');
  R('nahan', '청자 철화 나한상', 'Arhat', '고려의 도공', '13~14세기', '미국 메트로폴리탄 미술관', '청자 · 높이 17.8cm', '청자 철화 나한상 고려-靑磁鐵畫羅漢像 高麗-Arhat MET DP343180.jpg', MET + '57511', '손바닥만 한 수행자');
  R('yongmeori', '금동 용머리 장식과 풍경', 'Dragon finial and wind chime', '고려의 금속 장인', '10세기', '미국 메트로폴리탄 미술관', '금동 · 용머리 길이 39.4cm', '금동 용머리 모양 처마 끝 장식과 작은 종 고려-金銅龍頭吐首風鐸 高麗-Rafter finial in the shape of a dragon’s head and wind chime MET DT4423.jpg', MET + '50325', '처마 끝에서 울던 용');
  R('geumdong-yeorae', '금동여래입상', 'Standing Buddha', '통일신라의 조각가', '8세기', '미국 메트로폴리탄 미술관', '금동 · 높이 14cm', '금동여래입상 통일신라 -金銅如來立像 統一新羅-Standing Buddha MET DT5222.jpg', MET + '39886', '손안에 들어오는 부처');
  R('silla-jar', '신라 항아리와 그릇받침', 'Jar and tall stand', '신라의 도공', '5세기 중반', '미국 메트로폴리탄 미술관', '토기 · 높이 54.6cm', '단지와 그릇받침 삼국, 신라 -壺, 器臺 三國, 新羅-Jar and tall stand with perforated base MET DP253577.jpg', MET + '39519', '구멍 뚫린 높은 받침');
  R('inhwa-urn', '통일신라 도장무늬 뼈단지', 'Covered urn', '통일신라의 도공', '8세기', '미국 메트로폴리탄 미술관', '토기 · 높이 22.9cm', '손잡이 달린 인화 무늬 합 통일신라-把手有蓋印花文盒 統一新羅-Covered urn with geometric decoration MET DP253558.jpg', MET + '39513', '도장 수천 번으로 덮은 그릇');

  D('hak-maebyeong', '청자 상감 구름 학 매병', 'Maebyeong with cranes and clouds', '고려의 도공', '13세기 후반', '미국 메트로폴리탄 미술관', '상감청자 · 높이 29.2cm', '청자 상감 구름 학 무늬 매병 고려-靑磁象嵌雲鶴文梅甁 高麗-Maebyeong decorated with cranes and clouds MET DT4857.jpg', MET + '39590', '푸른 하늘을 나는 학');
  D('gukhwa-byeong', '청자 상감 국화 연꽃잎 병', 'Bottle with chrysanthemums', '고려의 도공', '13세기 후반~14세기', '미국 메트로폴리탄 미술관', '상감청자 · 높이 34.6cm', '청자 인화 상감 국화 연꽃잎 무늬 병 고려-靑磁印花象嵌菊花蓮瓣文甁 高麗-Bottle decorated with chrysanthemums and lotus petals MET DT11754.jpg', MET + '50357', '도장과 상감이 만든 꽃밭');
  D('pyojubak', '청자 표주박 모양 주전자', 'Gourd-shaped ewer', '고려의 도공', '12세기 초', '미국 메트로폴리탄 미술관', '청자 · 높이 26.7cm', '청자 양각 갈대물새 무늬 표주박 모양 주전자 고려-靑磁陽刻葦蘆水禽文瓢形注子 高麗-Gourd-shaped ewer decorated with waterfowl and reeds MET DP254514.jpg', MET + '39589', '갈대밭이 새겨진 주전자');
  D('najeon-hap', '고려 나전 대모 국화무늬 합', 'Trefoil box with chrysanthemums', '고려의 나전 장인', '12세기 무렵', '미국 메트로폴리탄 미술관', '나전·대모 칠기 · 길이 10.2cm', '나전 대모 칠 국화 넝쿨 무늬 꽃 모양 합 고려-螺鈿玳瑁漆菊唐草文半花形盒 高麗-Trefoil-shaped covered box with decoration of chrysanthemums MET DT202830.jpg', MET + '39957', '손가락 두 마디 높이의 우주');
  D('najeon-ham', '나전 꽃무늬 함', 'Box with floral decoration', '조선의 나전 장인', '18세기', '미국 메트로폴리탄 미술관', '나전칠기 · 길이 32.1cm', '나전 칠 꽃 무늬 함 조선-螺鈿漆花文函 朝鮮-Box with floral decoration MET DP311915.jpg', MET + '40526', '검은 칠 위에 크게 핀 꽃');
  D('najeon-moran', '나전 모란넝쿨 서류함', 'Stationery box with peony scrolls', '조선의 나전 장인', '15~16세기', '미국 메트로폴리탄 미술관', '나전칠기 · 길이 36.5cm', '나전 칠 모란 넝쿨 무늬 서류함 조선-螺鈿漆牡丹唐草文書類函 朝鮮-Stationery box decorated with peony scrolls MET DP704160.jpg', MET + '40524', '끊이지 않는 넝쿨');
  D('buncheong-pyeonbyeong', '분청사기 모란무늬 납작병', 'Buncheong flask with peonies', '조선의 도공', '15세기 후반', '미국 메트로폴리탄 미술관', '분청사기 · 높이 21cm', '분청사기 박지 모란 무늬 납작병 조선-粉靑沙器剝地牡丹文扁甁 朝鮮-Flask-shaped bottle with peony decoration MET DT8455.jpg', MET + '42308', '긁어내서 피운 모란');
  D('yong-cheonghwa', '백자 청화 용무늬 항아리', 'Blue-and-white dragon jar', '조선의 사기장과 화원', '18세기 후반', '미국 메트로폴리탄 미술관', '청화백자 · 높이 43.8cm', '백자 청화 용 무늬 항아리 조선 -白磁靑畫龍文壺 朝鮮-Dragon jar MET DP271362.jpg', MET + '76114', '왕실의 잔치에 선 용');
  D('yong-cheolhwa', '백자 철화 용무늬 항아리', 'Jar with iron-painted dragon', '조선의 도공', '17세기', '미국 메트로폴리탄 미술관', '철화백자 · 높이 26cm', '백자 철화 용 무늬 항아리 조선-白磁鐵畫龍文壺 朝鮮-Jar decorated with dragons MET DP257928.jpg', MET + '73217', '웃음 나는 용 한 마리');
  D('jip-yeonjeok', '백자 청화 집모양 연적', 'House-shaped water dropper', '조선의 도공', '19세기', '미국 메트로폴리탄 미술관', '청화백자 · 높이 8.3cm', '백자 청화 집 모양 연적 조선-白磁靑畫家形硯滴 朝鮮-Water dropper in the shape of a house MET DP272584.jpg', MET + '77917', '책상 위의 작은 기와집');
  D('cheolchae-maebyeong', '청자 철채 국화무늬 매병', 'Maebyeong with iron-brown ground', '고려의 도공', '13세기', '미국 메트로폴리탄 미술관', '청자 · 높이 27.3cm', '청자 철채 국화 무늬 매병 고려-青磁鐵彩菊花文梅瓶 高麗-Maebyeong with chrysanthemum decoration MET DP254502.jpg', MET + '42306', '검은 바탕에 흰 국화');

  A('muryangsu', '부석사 무량수전', 'Muryangsujeon, Buseoksa', '고려의 대목', '고려 (1376년 중건 기록)', '경북 영주 부석사', '목조 · 팔작지붕', 'Muryangsujeon at Buseoksa 02.jpg', 'https://encykorea.aks.ac.kr/Article/E0024299', '배흘림기둥에 기대서서');
  A('geunjeong', '경복궁 근정전', 'Geunjeongjeon', '조선의 대목', '1867 중건', '서울 경복궁', '목조 · 2층 지붕', 'Seoul Geunjeongjeon 01.jpg', 'https://mediahub.seoul.go.kr/archives/2008034', '겉은 두 층, 안은 한 층');
  A('hyangwon', '경복궁 향원정', 'Hyangwonjeong', '조선의 대목', '19세기 후반', '서울 경복궁', '목조 · 육각 2층 정자', 'Hyangwonjeong photo Don Ramey Logan.jpg', 'https://mediahub.seoul.go.kr/archives/2003176', '향기가 멀리 가는 정자');
  A('dabotap', '불국사 다보탑', 'Dabotap pagoda', '통일신라의 석공', '8세기 중반', '경북 경주 불국사', '화강암 · 높이 약 10m', 'Dabotap at Bulguksa.jpg', 'https://encykorea.aks.ac.kr/Article/E0018943', '돌로 짠 목조건축');
  A('seokgatap', '불국사 삼층석탑 (석가탑)', 'Seokgatap pagoda', '통일신라의 석공', '8세기 중반', '경북 경주 불국사', '화강암 · 높이 약 10m', 'Seokgatap Pagoda.jpg', 'https://encykorea.aks.ac.kr/Article/E0024943', '덜어낼 것이 없는 비례');
  A('sungnye', '숭례문', 'Sungnyemun Gate', '조선의 대목', '1398 (2013 복구)', '서울 중구', '석축 위 목조 문루', 'Sungnyemun Gate.jpg', 'https://theme.archives.go.kr/next/koreaOfRecord/sungnyemunGate.do', '불을 견디고 다시 선 문');
  A('mandaeru', '병산서원 만대루', 'Mandaeru, Byeongsan Seowon', '조선의 선비와 목수', '조선', '경북 안동 병산서원', '목조 누각', '만대루.jpg', 'https://encykorea.aks.ac.kr/Article/E0023102', '기둥 사이가 액자가 되는 곳');
  A('janggyeong', '해인사 장경판전', 'Janggyeong Panjeon', '조선의 장인', '15세기 후반', '경남 합천 해인사', '목조 · 대장경판 보관 건물', '20170812.해인사 장경판전(Haeinsa Janggyeong Panjeon).01.jpg', 'https://encykorea.aks.ac.kr/Article/E0062725', '바람이 지키는 도서관');
  A('cheomseong', '첨성대', 'Cheomseongdae', '신라의 석공', '7세기 (선덕여왕 때)', '경북 경주', '화강암 · 높이 약 9m', 'Cheomseongdae 첨성대.jpg', 'https://encykorea.aks.ac.kr/Article/E0034876', '하늘을 보는 돌 항아리');
  A('wolji', '경주 동궁과 월지', 'Donggung and Wolji', '신라', '674 조성', '경북 경주', '연못과 전각 (복원)', 'Donggung Palace 01.jpg', 'https://dh.aks.ac.kr/~heritage/wiki/index.php/%EA%B2%BD%EC%A3%BC_%EB%8F%99%EA%B6%81%EA%B3%BC_%EC%9B%94%EC%A7%80', '물에 비친 신라의 밤');
  A('jeongnimsa', '정림사지 오층석탑', 'Jeongnimsa five-story pagoda', '백제의 석공', '7세기', '충남 부여', '화강암 · 높이 약 8.3m', 'Jeongnimsa Temple 03.jpg', 'https://encykorea.aks.ac.kr/Article/E0024447', '백제가 남긴 가장 우아한 선');
  A('injeong', '창덕궁 인정전', 'Injeongjeon', '조선의 대목', '1804 재건', '서울 창덕궁', '목조 · 2층 지붕', 'Injeongjeon Hall 01.jpg', 'https://encykorea.aks.ac.kr/Article/E0028017', '전통 지붕 아래 서양 커튼');
})();

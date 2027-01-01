// 한국 작품 넷째 묶음 (2027-01). 긴 해설은 kr4-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const MET = 'https://www.metmuseum.org/art/collection/search/';
  const NY = '미국 메트로폴리탄 미술관';
  const DAN = 'https://encykorea.aks.ac.kr/Article/E0011079';
  const add = (cat, id, title, en, by, year, where, spec, file, ref, hook) =>
    window.WORKS.push({ id: 'k4-' + id, cat, region: 'kr', pack: 'kr4', title, en, by, year, where, spec, file, ref, hook, story: [], look: [] });
  const P = (...a) => add('painting', ...a), R = (...a) => add('relic', ...a), D = (...a) => add('design', ...a);
  // 메트로폴리탄 소장품은 번호와 파일 이름만 다르다
  const M = (kind, id, title, en, year, spec, no, file, hook, by) =>
    add(kind, id, title, en, by || '이름 모를 장인', year, NY, spec, file, MET + no, hook);

  P('yeonsa', '연사모종도', '煙寺暮鍾圖', '전 안견', '15세기 후반', NY, '비단에 먹 · 89.9×45.4cm', '해질녘 산사의 종소리 조선-煙寺暮鍾圖 朝鮮-Evening bell from mist-shrouded temple (left); Autumn moon over Lake Dongting (right) MET DT219.jpg', MET + '50897', '안개 속에서 들리는 종');
  P('gyehoe', '동갑계회도', '同庚契會圖', '이름 모를 화가', '1551년 무렵', NY, '비단에 채색 · 129.5×67.9cm', '같은 해에 태어난 관리들의 친목 모임 조선-同庚契會圖 朝鮮-Gathering of government officials MET DP161547.jpg', MET + '74448', '동갑내기 관리들의 기념 그림');
  P('gimyeong', '기명절지도 병풍', '器皿折枝圖', '전 장승업', '1894', NY, '10폭 병풍 · 종이에 먹 · 195.6×431.8cm', '전(傳) 오원 장승업 (1843–1897) 청동기와 화초가 있는 정물화 조선-傳 吾園 張承業 器皿折枝圖 朝鮮-Still life with bronze vessels and flowering plants MET DP328600.jpg', MET + '646996', '옛 그릇과 꺾은 가지');
  P('hyangyeon', '평안감사 향연도 · 부벽루 연회', '浮碧樓宴會圖', '전 김홍도', '18세기 후반', '국립중앙박물관', '종이에 채색', 'Kim Hong-do, Feast for the Pyongyang Governor (1, Dinner).jpg', DAN, '대동강이 내려다보이는 잔치');
  P('mogu', '모구양자도', '母狗養子圖', '김홍도', '18세기', '간송미술관', '비단에 채색', 'Moguyangjado.JPG', DAN, '어미 개와 강아지의 낮');
  P('jukho', '죽하맹호도', '竹下猛虎圖', '김홍도·임희지', '18세기', '개인 소장', '비단에 채색', '죽하맹호도.jpg', DAN, '대숲 아래의 호랑이');
  P('chuseong', '추성부도', '秋聲賦圖', '김홍도', '1805', '국립중앙박물관', '종이에 옅은 채색', 'Kim Hong-do, Chuseongbu-large.jpg', 'https://itwiki.kr/w/%EC%B6%94%EC%84%B1%EB%B6%80%EB%8F%84', '가을이 내는 소리');
  P('samgong', '삼공불환도', '三公不換圖', '김홍도', '1801', '삼성미술관 리움', '8폭 병풍 · 비단에 채색 · 133.7×418.4cm', 'Kim Hong-do, Samgongbulhwando.jpg', 'https://mobile.newsis.com/view/NISX20181004_0000433676', '정승 자리와도 바꾸지 않을 삶');
  P('igap', '이갑전로도', '二甲傳蘆圖', '김홍도', '18세기', '국립중앙박물관', '종이에 옅은 채색', '이갑전로도(二甲傳蘆圖), 김홍도.jpg', 'https://www.museum.go.kr/site/main/relic/search/view?relicId=205412', '게 두 마리에 담은 응원');
  add('painting', 'balyeon', '발연', '鉢淵', '김홍도', '1788년 무렵', '미국 하버드 미술관', '비단에 먹과 옅은 채색', 'Alms-bowl Pond in the Diamond Mountains, by Kim Hong-do, Korea, Joseon dynasty, c. 1788 AD, album leaf, ink and light color on silk - Sackler Museum - Harvard University - DSC01672.jpg', 'https://encykorea.aks.ac.kr/Article/E0007525', '바리때 모양의 못');

  M('design', 'deombeong', '분청사기 덤벙 사발', '粉靑沙器粉粧碗', '16세기 전반', '분청사기 · 지름 17.1cm', '39571', '분청사기 덤벙 분장 완 조선-粉靑沙器粉粧碗 朝鮮-Bowl MET DP102313.jpg', '흰 흙에 덤벙 담갔다');
  M('design', 'eareup', '백자 두 귀 잔', '白磁兩耳盞', '15세기', '백자 · 지름 11.4cm', '39884', '백자 두 귀 (달린) 잔 조선-白磁兩耳盞 朝鮮-Wine cup with ear handles MET DP295374.jpg', '두 손으로 드는 흰 잔');
  M('design', 'bowl1847', '백자 청화 꽃무늬 대접', '白磁靑畫花文大楪', '1847년', '백자 청화 · 지름 18.9cm', '75833', '백자 청화 꽃 무늬 대접 조선-白磁靑畫花文大楪 朝鮮-Bowl with floral and abstract designs MET DP254528.jpg', '푸른 창 속의 꽃');
  M('design', 'subok', '백자 청화 수복 글자 대접', '白磁靑畫壽福文大楪', '19세기', '백자 청화 · 지름 21cm', '78453', '백자 청화 수복 글자 장식 대접 조선-白磁靑畫壽福文大楪 朝鮮-Bowl decorated with auspicious characters MET DP702962.jpg', '오래 살고 복 받으라고');
  M('design', 'bakji', '분청사기 모란 국화 대접', '粉靑沙器印花剝地牡丹菊花文大楪', '15세기', '분청사기 · 지름 19.2cm', '64881', '분청사기 인화박지 모란 국화 무늬 대접 조선-粉靑沙器印花剝地牡丹菊花文大楪 朝鮮-Bowl decorated with peony leaves and chrysanthemum MET DT5388.jpg', '긁어내고 찍어 낸 꽃');
  M('design', 'janheung', '분청사기 ‘경주장흥고’ 대접', '粉靑沙器印花菊花文‘慶州長興庫’銘大楪', '15세기 중엽', '분청사기 · 지름 18.4cm', '57354', '분청사기 인화 국화 무늬-경주장흥고-명대접 조선-粉靑沙器印花菊花文‘慶州長興庫’銘大楪 朝鮮-Dish with inscription and decorated with chrysanthemums and rows of dots MET DP240229.jpg', '그릇에 새긴 관청 이름');
  M('design', 'naeseom', '분청사기 ‘내섬’ 대접', '粉靑沙器印花菊花龜甲文‘內贍’銘大楪', '15세기 중엽', '분청사기 · 지름 18.4cm', '72307', '분청사기 인화 국화 거북등 무늬 -내섬-명 대접 조선-粉靑沙器印花菊花龜甲文‘內贍’銘大楪 朝鮮-Bowl with inscription and chrysanthemums and tortoiseshell decoration MET DP253529.jpg', '점점이 찍은 우주');
  M('design', 'seungban', '청자 상감 모란 승반', '靑磁象嵌牡丹文承盤', '12세기 후반', '고려 청자 · 지름 16.5cm', '42286', '청자 상감 모란 무늬 주전자 받침 고려-靑磁象嵌牡丹文承盤 高麗-Basin with peony decoration MET DP253573.jpg', '주전자를 받치던 그릇');
  M('design', 'oil1', '청자 상감 모란 기름병', '靑磁象嵌牡丹文油甁', '12세기 후반', '고려 청자 · 지름 9.5cm', '42285', '청자 상감 모란 무늬 기름병 고려-靑磁象嵌牡丹文油甁 高麗-Oil bottle with peony decoration MET DP253909.jpg', '손바닥 위의 모란');
  M('design', 'oil2', '청자 역상감 모란 기름병', '靑磁逆象嵌牡丹文油甁', '12세기 말', '고려 청자 · 지름 8.3cm', '42282', '청자 상감 모란 무늬 기름병 고려-靑磁象嵌牡丹文油甁 高麗-Oil bottle decorated with peony leaves MET DP253906.jpg', '바탕을 파내 남긴 잎');
  M('design', 'yanggak', '청자 양각 모란 대접', '靑磁陽刻牡丹文大楪', '12세기 전반', '고려 청자 · 지름 19.4cm', '42270', '청자 양각 모란 무늬 대접 고려-靑磁陽刻牡丹文大楪 高麗-Bowl with foliate rim and peony decoration MET DP254518.jpg', '꽃잎처럼 벌어진 그릇');
  M('design', 'baekjajan', '고려 백자 음각 국화 잔', '白磁陰刻菊花文盞', '12세기', '고려 백자 · 지름 8.4cm', '52088', '백자 음각 국화 무늬 잔 고려-白磁陰刻菊花文盞 高麗-Small bowl decorated with chrysanthemum MET 22 141 35 Int1 sf.jpg', '드문 고려의 흰 그릇');
  M('design', 'oil3', '청자 음각 당초 기름병', '靑磁陰刻唐草文油甁', '12세기', '고려 청자 · 지름 10.2cm', '42276', '청자 음각 당초 무늬 기름병 고려-青磁陰刻唐草文油甁 高麗-Oil bottle decorated with floral scrolls and lotus petals MET DP253916.jpg', '덩굴이 감도는 작은 병');
  M('design', 'flute', '청자 상감 피리', '靑磁象嵌雲鶴菊花文笛', '13세기', '고려 청자 · 길이 36.5cm', '74426', '청자 상감 구름 학 국화 무늬 피리 고려-靑磁象嵌雲鶴菊花文笛 高麗-Vertical flute decorated with chrysanthemums, cranes, and clouds MET DP159058.jpg', '흙으로 구운 피리');
  M('design', 'moja', '청자 상감 구름 학 합', '靑磁象嵌雲鶴文母子盒', '13~14세기', '고려 청자 · 지름 14.6cm', '57506', '청자 상감 구름 학 무늬 모자합 고려-靑磁象嵌雲鶴文母子盒 高麗-Box from set of five decorated with cranes and clouds MET DP275597.jpg', '뚜껑 위를 나는 학');
  M('design', 'geumchae', '청자 상감 금채 국화 항아리', '靑磁象嵌金彩菊花文小壺', '13세기 후반', '고려 청자 · 높이 6.4cm', '52081', '청자 상감 금채 국화 무늬 작은 항아리 고려-靑磁象嵌金彩菊花文小壺 高麗-Small jar and cover decorated with chrysanthemums, cranes, and clouds MET DP253899.jpg', '청자에 얹은 금');
  M('design', 'donghwa', '청자 동화 상감 기름병', '靑磁銅畫象嵌菊花牡丹文油甁', '13세기', '고려 청자 · 지름 7.9cm', '42293', '청자 동화 상감 국화 모란 무늬 기름병 고려-靑磁銅畫象嵌菊花牡丹文油甁 高麗-Oil bottle decorated with peonies and chrysanthemums MET DP252962.jpg', '붉은 점 몇 개의 힘');
  M('design', 'najeonbox', '나전 모란넝쿨 작은 상자', '螺鈿漆牡丹唐草文箱子', '15~16세기', '나전칠기 · 가로세로 9.8cm', '40499', '나전 칠 모란 넝쿨 무늬 상자-조선-螺鈿漆牡丹唐草文箱子 朝鮮-Box with decoration of peony scrolls MET DP138503.jpg', '손안의 무지갯빛');
  M('design', 'najeoncloth', '나전 모란넝쿨 옷상자', '螺鈿漆牡丹唐草文衣箱子', '17세기', '나전칠기 · 가로 79.1cm', '40525', '나전 칠 모란 넝쿨 무늬 옷상자-조선-螺鈿漆牡丹唐草文衣箱子 朝鮮-Clothing box decorated with peony scrolls MET DP704158.jpg', '옷을 품은 꽃밭');
  M('design', 'eunhap', '고려 은제 합', '銀製盒', '고려 (918~1392년)', '은 · 지름 2.7cm', '57461', '은제 합 고려-銀製盒 高麗-Covered box MET DP275575.jpg', '손끝만 한 은 그릇');
  M('design', 'needle', '고려 은 침통', '銀製鍍金針筒', '고려 시대', '은에 금도금 · 길이 7.3cm', '57444', '은제도금 (은에 금을 입힌) 침통 고려-銀製鍍金針筒 高麗-Needle case and bobbin MET DP257822.jpg', '바늘의 집');
  M('design', 'mirrorflower', '고려 꽃 모양 거울', '銅製花文花形鏡', '12세기 전반', '청동 · 지름 21.6cm', '40405', '동제 꽃 무늬 꽃 모양 거울 고려-銅製花文花形鏡 高麗-Mirror decorated with flowers MET LC-11 48 3 001.jpg', '꽃잎을 두른 거울');
  M('design', 'mirrorphoenix', '고려 봉황 무늬 거울', '銅製鳳凰文八花形鏡', '12세기 전반', '청동 · 지름 16.5cm', '50445', '동제 봉황 무늬 꽃 모양 거울 고려-銅製鳳凰文八花形鏡 高麗-Mirror decorated with phoenixes and flowers MET DP100671.jpg', '거울 뒷면의 두 봉황');
  M('relic', 'myoji', '오명항 묘지', '海恩府院君吳命恒墓誌', '1736년', '백자 청화 · 34매 · 각 25.1×7cm', '49812', '해은부원군 오명항 묘지 조선-海恩府院君 吳命恒 墓誌 朝鮮-Epitaph tablets (Myoji), set of thirty-four MET DP258211.jpg', '흰 판에 적은 한 사람의 생애');
  M('relic', 'stand', '신라 구멍 뚫린 그릇받침', '器臺', '5~6세기', '토기 · 높이 40.6cm', '39516', '그릇받침 삼국, 신라-器臺 三國, 新羅-Stand with perforated base MET DT4132.jpg', '항아리를 높이 받들던 자리');
  M('relic', 'urn', '통일신라 도장무늬 합', '把手有蓋印花文盒', '8세기', '토기 · 높이 23.2cm', '39511', '손잡이 달린 인화 무늬 합 통일신라-把手有蓋印花文盒 統一新羅-Covered urn with geometric decoration MET DP253254.jpg', '빼곡히 찍은 작은 무늬');
})();

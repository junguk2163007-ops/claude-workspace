// 한국 작품 여섯째 묶음 (2027-01): 고려 공예와 조선 그림. 긴 해설은 kr6-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const CMA = 'https://clevelandart.org/art/';
  const CL = '미국 클리블랜드 미술관';
  const NMK = '국립중앙박물관';
  const DOCS = 'https://commons.wikimedia.org/wiki/File:';
  const add = (cat, id, title, en, by, year, where, spec, file, ref, hook) =>
    window.WORKS.push({ id: 'k6-' + id, cat, region: 'kr', pack: 'kr6', title, en, by, year, where, spec, file, ref, hook, story: [], look: [] });
  // 클리블랜드의 고려 소장품
  const G = (cat, id, title, en, year, spec, name, no, hook, ext) =>
    add(cat, id, title, en, '이름 모를 장인', year, CL, spec,
      'Korea, Goryeo period - ' + name + ' - ' + no + ' - Cleveland Museum of Art.' + (ext || 'tif'), CMA + no, hook);
  // 그 밖의 소장처 (Wikimedia Commons 파일)
  const V = (cat, id, title, en, by, year, where, spec, file, hook) =>
    add(cat, id, title, en, by, year, where, spec, file, DOCS + encodeURIComponent(file.replace(/ /g, '_')), hook);
  const P = 'painting', D = 'design', R = 'relic';

  G(D, 'lotusbowl', '청자 양각 연꽃잎 대접', '靑磁陽刻蓮瓣文大楪', '12세기', '청자', 'Bowl with Lotus Petal Design in Relief', '1942.721', '그릇이 곧 연꽃', 'jpg');
  G(D, 'ironvase', '청자 철화 꽃무늬 병', '靑磁鐵畫花文甁', '12세기', '청자 철화 · 높이 26.4cm', 'Vase with Floral Design', '1919.655', '갈색 붓으로 그린 꽃');
  G(D, 'dish', '청자 상감 풀꽃무늬 접시', '靑磁象嵌草花文楪匙', '14세기', '청자 상감', 'Dish with Inlaid Plant Design', '1921.671', '얕은 그릇의 고요');
  G(D, 'smallbox', '청자 상감 국화무늬 작은 합', '靑磁象嵌菊花文盒', '13세기', '청자 상감 · 지름 9.1cm', 'Box and Cover with Inlaid Chrysanthemum Design', '1918.423', '화장품을 담던 작은 합');
  G(D, 'bambooewer', '청자 죽순 모양 주전자', '靑磁竹筍形注子', '12세기', '청자 음각 · 높이 18.2cm', 'Wine Ewer with Incised Bamboo Shoot Design', '1928.179', '죽순이자 연꽃 봉오리');
  G(D, 'stand1', '청자 상감 국화무늬 잔받침', '靑磁象嵌菊花文托盞', '12세기', '청자 상감 · 높이 6.1cm', 'Floral-shaped Cup Stand with Inlaid Chrysanthemum Design', '1970.503', '꽃잎 모양의 받침');
  G(D, 'reedvase', '청자 상감 연꽃 갈대무늬 매병', '靑磁象嵌蓮蘆文梅甁', '14세기', '청자 상감 · 높이 33cm', 'Vase with Inlaid Lotus and Reed Design', '1918.472', '매화 한 가지를 위한 병');
  G(R, 'buddhahead', '금동 불두', '金銅佛頭', '10세기', '금동 · 높이 8.6cm', 'Head of Buddha', '1985.190', '손바닥 안의 얼굴');
  G(D, 'lotusewer', '청자 음각 연꽃무늬 주전자', '靑磁陰刻蓮花文注子', '12세기', '청자 음각 · 높이 22.4cm', 'Wine Pot with Incised Lotus Design', '1921.628', '새겨 넣은 연꽃', 'jpg');
  G(R, 'ornament', '청동 연꽃 원앙 장식', '靑銅蓮花鴛鴦文裝飾', '12세기', '청동 · 3.4×2.5cm', 'Ornament with Lotus and Mandarin Duck Design', '1917.1045', '3센티미터의 연못');
  G(R, 'bell', '청동 작은 범종', '靑銅小鐘', '13세기', '청동 · 높이 22.6cm', 'Bronze Ritual Bell', '1992.118', '법당에 울리던 작은 종');
  G(D, 'stand2', '청자 꽃모양 잔받침', '靑磁花形托盞', '12~13세기', '청자 · 지름 13.9cm', 'Floral-shaped Cup Stand', '1918.430', '비취색 꽃받침');
  G(R, 'bronzebottle', '청동 광구병', '靑銅廣口甁', '12세기', '청동 · 높이 26.3cm', 'Wide-Mouthed Bottle', '1991.227', '푸른 녹이 입힌 병');
  G(D, 'flowerbowl', '청자 꽃모양 대접', '靑磁花形大楪', '12세기', '청자 · 높이 7.6cm', 'Floral-shaped Bowl', '1970.560', '입술이 꽃잎처럼');
  G(D, 'gourdewer', '청자 표주박 모양 주전자', '靑磁瓢形注子', '13세기', '청자 · 높이 26.7cm', 'Gourd-shaped Wine Pot', '1921.632', '술을 담은 표주박');
  G(D, 'stand3', '청자 넓은 전 잔받침', '靑磁托盞', '14세기', '청자 · 지름 16.9cm', 'Floral-shaped Cup Stand', '1918.456', '연꽃 위의 잔 자리', 'jpg');
  G(R, 'gourdbronze', '청동 표주박 모양 병', '靑銅瓢形甁', '12세기', '청동 · 높이 33.5cm', 'Gourd-Shaped Bottle', '1992.113', '가늘고 긴 곡선');
  G(D, 'scrollbox', '청자 상감 국화 당초무늬 합', '靑磁象嵌菊唐草文盒', '고려', '청자 상감', 'Box and Cover with Inlaid Chrysanthemum and Scroll Design', '1921.635', '뚜껑 가득 국화', 'jpg');
  G(R, 'bellmirror', '종 모양 청동 거울', '鐘形銅鏡', '고려', '청동 · 15.6×9.6cm', 'Bell-shaped Mirror', '1917.679', '종을 닮은 거울');
  G(D, 'ironmaebyeong', '청자 철채 상감 꽃무늬 매병', '靑磁鐵彩象嵌花文梅甁', '고려', '청자 철채 상감 · 높이 29.7cm', 'Iron-glazed Prunus Vase with Inlaid Floral Design', '1961.270', '검은 바탕의 흰 꽃', 'jpg');
  G(D, 'mumewer', '청자 음각 국화무늬 주전자', '靑磁陰刻菊花文注子', '12~13세기', '청자 음각', 'Wine Pot with Incised Chrysanthemum Design', '1921.633', '단정한 어깨');
  G(R, 'censer', '청자 양각 연꽃잎 향로', '靑磁陽刻蓮瓣文香爐', '12세기', '청자 · 높이 12.8cm', 'Incense Burner with Lotus Petal Design in Relief', '1918.493', '연꽃에서 오르는 향');
  V(D, 'melonewer', '청자 상감 넝쿨무늬 참외 모양 주전자', '靑磁象嵌瓜形注子', '이름 모를 장인', '12~13세기', '미국 프리어 미술관', '청자 흑상감', 'Wine ewer in the form of a melon, Korea, Goryeo period, 1100s-1200s AD, stoneware, black inlay under celadon glaze - Freer Gallery of Art - DSC04844.jpg', '검은 바탕에 남긴 잎');
  G(R, 'amitaseated', '목조 아미타여래 좌상', '木造阿彌陀如來坐像', '14세기', '나무에 옻칠·금 · 높이 33cm', 'Seated Amitabha', '1995.67', '고요히 앉은 부처', 'jpg');
  G(R, 'scrollmirror', '넝쿨무늬 청동 거울', '唐草文銅鏡', '고려', '청동 · 지름 13.7cm', 'Mirror with Scroll Design', '1921.659', '거울 뒤의 꽃');
  G(D, 'oilbottle', '청자 당초무늬 기름병', '靑磁唐草文油甁', '12~13세기', '청자 · 높이 4.2cm', 'Oil Bottle with Scroll Design', '1928.162', '머릿기름을 담던 병');
  G(D, 'peonymae', '청자 음각 모란무늬 매병', '靑磁陰刻牡丹文梅甁', '12~13세기', '청자 음각 · 높이 31.5cm', 'Prunus Vase with Incised Peony Design', '1921.645', '숨은 듯 새긴 모란');
  G(R, 'tasselmirror', '술 달린 청동 거울', '銅鏡', '고려', '청동 · 지름 8.2cm', 'Mirror', '1917.680', '붉은 술이 남은 거울', 'jpg');
  G(D, 'flutedvase', '청자 세로골 광구병', '靑磁廣口甁', '11~12세기', '청자 음각 · 높이 25.2cm', 'Wide-Mouthed Vase', '1928.176', '골을 따라 흐르는 빛');
  G(D, 'flask', '청자 상감 연꽃무늬 병', '靑磁象嵌蓮花文甁', '13~14세기', '청자 상감', 'Flask with Inlaid Lotus Design', '1975.99', '둥근 창 속의 연꽃');
  G(R, 'kundika1', '청동 정병', '靑銅淨甁', '12세기', '청동 · 높이 33cm', 'Water Ewer for Rituals (Kundika)', '1992.141', '깨끗한 물의 병');
  G(D, 'cupsaucer', '청자 상감 국화무늬 잔과 받침', '靑磁象嵌菊花文盞托', '12~13세기', '청자 상감 · 높이 11.5cm', 'Floral-shaped Cup and Saucer with Inlaid Chrysanthemum Design', '1928.171', '국화 핀 술잔');
  G(D, 'treevase', '청자 상감 연꽃 매화 대나무무늬 병', '靑磁象嵌蓮梅竹文甁', '12세기', '청자 상감 · 높이 30.3cm', 'Vase with Inlaid Lotus, Plum, and Bamboo Design', '1918.471', '창 안에 그린 나무', 'jpg');
  G(R, 'kundika2', '첨대 솟은 청동 정병', '靑銅淨甁', '12세기 후반', '청동 · 높이 39.5cm', 'Water Ewer for Rituals (Kundika)', '1991.58', '관음의 물병');
  G(D, 'melonpeony', '청자 상감 국화무늬 참외 모양 주전자', '靑磁象嵌菊花文瓜形注子', '13세기', '청자 상감 · 높이 18.3cm', 'Melon-shaped Ewer with Incised Peony Design', '1921.618', '골마다 핀 국화', 'jpg');
  G(D, 'flowercup', '청자 음각 국화무늬 꽃모양 잔', '靑磁陰刻菊花文花形盞', '12~13세기', '청자 음각 · 높이 6.9cm', 'Floral-shaped Cup with Incised Chrysanthemum Design', '1918.427', '손안의 꽃 한 송이');
  G(D, 'figureewer', '청자 상감 인물 버들무늬 주전자', '靑磁象嵌人物柳文注子', '13세기', '청자 상감 · 높이 20.4cm', 'Pitcher with Inlaid Figure and Willow Design', '1917.356', '버드나무 아래 두 사람');
  G(D, 'openwork', '청자 투각 돈 조각', '靑磁透刻墩片', '13세기', '청자 투각 · 27.5×20.3cm', 'Fragment of Garden Stool with Openwork Design', '1918.418', '바람이 지나는 의자');
  G(R, 'phoenixmirror', '여덟 꽃잎 봉황 거울', '八花形花鳳文銅鏡', '12세기', '청동 · 지름 13.4cm', 'Eight-foiled Mirror with Flower and Phoenix Design', '1921.660', '꽃 모양의 거울');
  G(R, 'sutracase', '금동 경갑', '金銅經匣', '12세기', '금동 · 10.2×6.5cm', 'Sutra Container', '1998.121', '몸에 지니던 작은 경전함');
  G(D, 'phoenixbox', '청자 상감 봉황무늬 합', '靑磁象嵌鳳凰文盒', '고려', '청자 상감 · 지름 19.4cm', 'Box and Cover with Inlaid Phoenix Design', '1916.1186', '뚜껑 위의 봉황');

  V(P, 'dokseo', '독서여가', '讀書餘暇', '겸재 정선', '18세기', '간송미술관', '채색화', 'Jeong Seon-Taking a reast after reading books-1.jpg', '책을 덮고 툇마루에서');
  V(P, 'seogyo', '경성 서교', '京城西郊圖', '겸재 정선', '1731', NMK, '종이에 먹', '겸재 필 경성서교도.jpg', '한양 서쪽 바깥의 산');
  V(P, 'gaehwa', '개화사', '開花寺', '겸재 정선', '18세기', '개인 소장', '옅은 채색', 'Gaehwasa temple by Jeong Seon.jpg', '산허리의 절과 강의 배');
  V(P, 'yoji', '요지연도', '瑤池宴圖', '이름 모를 화원', '19세기', '경기도박물관', '8폭 병풍 · 채색', '요지연도 경기도박물관 소장본.jpg', '서왕모의 복숭아 잔치');
  V(P, 'kang70', '강세황 일흔 살 자화상', '姜世晃七十歲自畫像', '표암 강세황', '1782', '개인 소장', '비단에 채색', '강세황 강세황70세자화상 1782 4453.jpg', '관모에 평상복');
  V(P, 'namul', '나물 캐기', '採艾圖', '공재 윤두서', '18세기 초', '해남 윤씨 종가', '옅은 채색', '윤두서 채애도.jpg', '비탈의 두 여인');
  V(P, 'jindan', '진단타려도', '陳摶墮驢圖', '공재 윤두서', '1715', NMK, '비단에 채색', '나귀에서 떨어지는 진단선생.jpg', '기뻐서 나귀에서 떨어지다');
  V(P, 'monk', '노승도', '老僧圖', '공재 윤두서', '18세기 초', NMK, '종이에 먹 · 57.4×36.9cm', '늙은 승려.jpg', '지팡이 하나로 걷는 길');
  V(P, 'sosang3', '소상팔경 병풍 셋째 폭', '瀟湘八景圖', '전 김득신', '18~19세기', '프랑스 기메박물관', '8폭 병풍 · 종이에 먹과 채색', 'Kim Tuk-sin (1754-1822). Eight views of Hsiao-Hsiang Lake. Screen. 3rd fold. Musée Guimet MA 12111.jpg', '겹겹 산과 마을');
  V(P, 'sosang4', '소상팔경 병풍 넷째 폭', '瀟湘八景圖', '전 김득신', '18~19세기', '프랑스 기메박물관', '8폭 병풍 · 종이에 먹과 채색', 'Kim Tuk-sin (1754-1822). Eight views of Hsiao-Hsiang Lake. Screen. 4th fold. Musée Guimet MA 12111.jpg', '물가에 닿는 산');
  V(P, 'cucumber', '초충도 · 오이와 개구리', '草蟲圖', '전 신사임당', '16세기', NMK, '종이에 채색', '20024 신사임당 초충도06 오이와 개구리.jpg', '밭둑의 작은 세계');
  V(P, 'cockscomb', '초충도 · 맨드라미와 쇠똥구리', '草蟲圖', '전 신사임당', '16세기', NMK, '종이에 채색', '신사임당 초충도(草蟲圖) 16세기 전반 12948.jpg', '붉은 맨드라미 아래');
  V(P, 'chaek', '책거리 병풍', '冊巨里', '이름 모를 화가', '19세기 말', '미국 스펜서미술관 전시작', '병풍 · 채색', "Chaekgeori (Scholar's Accoutrements), late 1800s, Korea.jpg", '책을 쌓아 그린 그림');
  add(P, 'tigerfamily', '호랑이 가족과 해', '虎圖', '이름 모를 화가', '19세기', CL, '종이에 채색 · 170×90.4cm', 'Korea, Joseon dynasty - Tiger Family - 1997.148 - Cleveland Museum of Art.tif', CMA + '1997.148', '새해 아침의 호랑이');
  V(P, 'irwol', '일월오봉도', '日月五峰圖', '이름 모를 화원', '조선', '조선 왕실', '병풍 · 채색', 'Irworobongdo.jpg', '임금의 자리 뒤');
  V(P, 'sipjang', '십장생도 병풍', '十長生圖', '이름 모를 화원', '19세기~20세기 초', '국립고궁박물관', '8폭 병풍 · 비단에 채색 · 185.7×339.2cm', '창덕6446 십장생도병풍.jpg', '오래 살기를 비는 풍경');
  add(P, 'official', '관복 입은 관리의 초상', 'Portrait of an Official', '이름 모를 화가', '19세기 초', CL, '비단에 채색 · 146×76.6cm', 'Korea, Joseon dynasty - Portrait of an Official - 1999.45 - Cleveland Museum of Art.tif', CMA + '1999.45', '표범 가죽에 앉은 관리');
})();

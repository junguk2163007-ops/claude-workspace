// 한국 작품 다섯째 묶음 (2027-01). 긴 해설은 kr5-text.js 에 있고, 그 작품을 볼 때 불러온다.
(() => {
  const CMA = 'https://clevelandart.org/art/';
  const CL = '미국 클리블랜드 미술관';
  const TNM = '일본 도쿄국립박물관';
  const AAM = '미국 샌프란시스코 아시아미술관';
  const DOCS = 'https://commons.wikimedia.org/wiki/File:';
  const add = (cat, id, title, en, by, year, where, spec, file, ref, hook) =>
    window.WORKS.push({ id: 'k5-' + id, cat, region: 'kr', pack: 'kr5', title, en, by, year, where, spec, file, ref, hook, story: [], look: [] });
  // 클리블랜드 소장품은 파일 이름이 "Korea, <시대> - <영문 제목> - <번호> - Cleveland Museum of Art.tif" 꼴이다
  const C = (kind, era, id, title, en, year, spec, name, no, hook, by, ext) =>
    add(kind, id, title, en, by || '이름 모를 장인', year, CL, spec,
      'Korea, ' + era + ' - ' + name + ' - ' + no + ' - Cleveland Museum of Art.' + (ext || 'tif'), CMA + no, hook);
  const J = (...a) => C(a[0], 'Joseon dynasty', ...a.slice(1));
  const S = (...a) => C(a[0], 'Unified Silla period', ...a.slice(1));
  const T = (...a) => C(a[0], 'Three Kingdoms period', ...a.slice(1));
  // 박물관 전시품 사진 (Wikimedia Commons, 퍼블릭 도메인·CC0)
  const V = (kind, id, title, en, year, where, spec, file, hook) =>
    add(kind, id, title, en, '이름 모를 장인', year, where, spec, file, DOCS + encodeURIComponent(file.replace(/ /g, '_')), hook);
  const P = 'painting', D = 'design', R = 'relic', N = '이름 모를 화가', M = '이름 모를 화승';

  J(P, 'eungjin', '영월당 응진 진영', '映月堂 眞影', '18세기', '비단에 채색·금 · 114.4×79.2cm', 'Portrait of the Great Master Yeongwoldang Eungjin', '1990.16', '불자를 든 큰스님', M);
  J(P, 'chiseong', '치성광여래회도', '熾盛光如來會圖', '1878', '비단에 채색·금 · 126.5×211cm', 'The Assembly of Tejaprabha Buddha', '1998.120', '북극성의 부처와 별들', M);
  J(P, 'samse', '불·보살 설법 두루마리', 'Assembly of Buddhist Deities', '1846', '비단에 채색 · 78×216cm', 'Assembly of Buddhist Deities', '1918.541', '나란히 앉은 다섯 빛무리', M);
  J(P, 'seongjung', '구름 속의 제자와 성중', 'Buddhist Deities', '18~19세기', '비단에 채색 · 4폭 병풍 · 114×115.2cm', 'Buddhist Deities', '1999.119', '큰 불화에서 남은 얼굴들', M);
  J(P, 'johm', '조현명 초상', '趙顯命 肖像', '19세기', '비단에 채색 · 35.6×27.3cm', 'Cho Hyun-myeong from Punhyang Cho Family', '1999.15.1', '영의정의 얼굴', N);
  J(P, 'jojh', '조재호 초상', '趙載浩 肖像', '19세기', '비단에 채색 · 35.6×27.3cm', 'Cho Jae-ho from Punhyang Cho Family', '1999.15.2', '정승이 된 조카', N);
  J(P, 'fisher', '뗏목 위의 은자', '漁釣 張志和', '19세기', '비단에 채색 · 화첩 · 22.5×24cm', 'Poet Fisherman', '1990.70', '낚싯대는 두고 학을 보다', N);
  J(P, 'qin', '솔 아래 금을 타는 선비', '松下彈琴', '19세기', '비단에 채색 · 화첩 · 23.5×23.8cm', 'Scholar Playing a Qin', '1990.69', '소나무 그늘의 소리', N);
  J(P, 'chilbo', '칠보산도 병풍', '七寶山圖', '19세기 말', '10폭 병풍 · 비단에 채색 · 폭마다 158.2×42.9cm', 'Seven Jeweled Mountain', '1989.6', '화산이 빚은 함경도의 산', N);
  J(P, 'tigers', '어미 호랑이와 새끼', '虎圖', '18세기', '종이에 먹 · 91.4×163.8cm', 'Tigers and Leopard Frolicking', '1998.292', '소나무 밑의 숨바꼭질', N);
  J(P, 'hunt', '호렵도 병풍', '胡獵圖', '19세기', '8폭 병풍 · 비단에 채색 · 214.6×345.4cm', 'Hunting Scene', '1993.239', '겨울 산을 달리는 사냥 행렬', N);
  J(P, 'bamboo', '월하죽도', '月下竹圖', '16세기', '종이에 먹 · 85.2×33.5cm', 'Bamboo in Moonlight', '1987.186', '대숲 위의 둥근 달', N);
  J(P, 'gibbons', '원숭이가 노는 선경 병풍', '仙境猿圖', '19세기 말~20세기 초', '6폭 병풍 · 삼베에 채색 · 104.8×393.7cm', 'Gibbons in a Landscape', '1996.256', '원숭이 가족의 낙원', N);
  J(P, 'stream', '계곡의 은거', '溪山幽居', '16세기', '비단에 먹 · 114.6×59.9cm', 'Dwelling by a Mountain Stream', '2015.517', '손님을 맞고 벗을 찾는 하루', N);
  J(P, 'geese', '갈대와 기러기', '蘆雁圖', '조선', '종이에 먹', 'Wild Geese and Reeds', '1915.631', '내려앉는 기러기 떼', N);
  J(P, 'moonboat', '달밤의 뱃놀이', '月下泛舟', '17세기', '비단에 먹 · 30×26.3cm', 'Boating in Moonlight', '1989.87', '벼랑 아래 조각배', N);

  J(D, 'hwagak', '화각 용무늬 합', '華角龍文盒', '17~18세기', '나무에 화각 · 지름 7.2cm', 'Incense Box with Dragon Design', '1988.54', '쇠뿔 아래 비치는 색');
  J(D, 'gyoui', '교의', '交椅', '18세기', '잣나무 · 높이 128.4cm', 'Altar High Chair (Kyo-Yi)', '1999.120.3', '조상이 앉는 높은 의자');
  J(D, 'jesang', '접이식 제상', '祭床', '1700년 무렵', '잣나무 · 97.5×116×82.5cm', 'Folding Table (Che-Sang) for Memorial Service', '1999.120.2', '제사 음식을 올리는 상', null, 'jpg');
  J(D, 'hwarot1', '활옷 · 모란', '闊衣', '18세기', '비단에 자수 · 116.9×177.8cm', 'Bride\'s Robe', '1918.550', '혼례 날의 붉은 옷');
  J(D, 'hwarot2', '활옷 · 봉황', '闊衣', '19세기', '비단에 자수 · 114.3×174cm', 'Bride\'s Robe', '1918.552', '마을이 돌려 입던 옷');
  J(D, 'husu', '후수', '後綬', '19세기 말~20세기 초', '비단에 자수 · 73×69.2cm', 'Back Apron for the Royal Ceremonial Robe', '1918.551.d', '예복 뒤에 드리우는 수');
  J(D, 'gwan', '조복의 양관', '梁冠', '19세기 말~20세기 초', '금칠한 종이·철사·검은 비단 · 높이 24.2cm', 'Crown for the Royal Ceremonial Costume', '1918.551.e', '금빛 예관');
  J(D, 'scroll', '나전 용봉무늬 긴 함', '螺鈿龍鳳文函', '1700년 무렵', '옻칠 나무에 자개·금속선 · 길이 87cm', 'Scroll Box with Dragon and Phoenix Design', '1990.15', '두루마리를 넣는 빛나는 상자');
  J(D, 'oxbox', '화각함', '華角函', '1800년 무렵', '나무에 화각 · 16.5×28.6cm', 'Box with Painted Ox Horn', '1920.37', '뿔 조각에 그린 동물들');
  J(D, 'fan', '혼례 자수 부채', '刺繡扇', '19세기 중반~20세기 중반', '비단 자수 · 지름 29.9cm', 'Embroidered Fan for Wedding Ceremony', '1918.559', '신부가 얼굴을 가리던 부채');
  J(D, 'najeonban', '나전 둥근 함', '螺鈿圓函', '19세기', '가죽 바탕 옻칠에 자개 · 지름 33.1cm', 'Box with Fish and Animal Design', '1987.42', '검은 옻 위의 연꽃과 새');
  J(D, 'gwiyal', '분청 귀얄 대접', '粉靑沙器', '15~16세기', '분청사기', 'Bowl with Brushing Decorations', '1970.559', '붓자국이 그대로 남다');
  J(D, 'dragonblue', '백자 청화 용무늬 입호', '白磁靑畫龍文壺', '1700년 무렵', '백자 청화 · 높이 39.5cm', 'Jar with Dragon Design', '1986.85', '여의주를 좇는 푸른 용');
  J(D, 'dragoniron', '백자 철화 운룡문 항아리', '白磁鐵畫雲龍文壺', '1675년 무렵', '백자 철화 · 높이 34.7cm', 'Jar with Dragon and Clouds Design', '1986.69', '거침없는 갈색 용');
  V(D, 'dragonsf', '백자 철화 구름용 항아리', '白磁鐵畫雲龍文壺', '17세기', AAM, '백자 철화', 'Jar with dragon design, Korea, Joseon dynasty, c. 1600-1675, porcelain, iron oxide under glaze - Asian Art Museum - San Francisco, CA - DSC07371.jpg', '둥근 몸을 감은 용');
  J(D, 'pilltong', '대나무 산수무늬 필통', '竹筆筒', '1800년 무렵', '대나무 조각 · 10.1×9cm', 'Brush Holder with Bamboo and Landscape Design', '1988.74', '선비 책상의 작은 산수');
  J(R, 'triad', '청동 아미타삼존상', '阿彌陀三尊像', '15세기', '청동에 도금 흔적 · 폭 54.6cm', 'Amitabha Triad', '1918.501', '연꽃 가지에 핀 세 존상');
  J(R, 'gamsil', '은입사 감실', '龕室', '18세기', '철에 은·구리 입사 · 30×35×14cm', 'Spirit House', '1999.120.1', '혼이 머무는 작은 집');

  S(R, 'necklace', '통일신라 목걸이', 'Necklace', '8세기', '옥·자수정·금·수정', 'Necklace', '1945.380', '자줏빛 곱은옥 두 개');
  S(D, 'jar', '꼭지 뚜껑 항아리', 'Vessel with Knobbed Lid', '7~10세기', '경질토기 · 높이 34.4cm', 'Vessel with Knobbed Lid', '1997.187', '가마 불이 남긴 검은 무늬');
  S(R, 'dog', '금동 개 모양 서진', '金銅書鎭', '7~10세기', '금동 · 5×2.7cm', 'Dog-shaped Paperweight', '1987.160', '손가락만 한 금빛 짐승');
  S(R, 'amita', '금동 아미타여래 입상', '金銅阿彌陀如來立像', '9세기', '금동 · 높이 25.4cm', 'Standing Amitabha', '1988.34', '옷 아래 드러나는 몸');
  S(R, 'gwaneum', '금동 관음보살 입상', '金銅觀音菩薩立像', '8세기', '금동 · 높이 18.5cm', 'Standing Avalokitesvara', '1998.80', '정병을 든 자비의 보살');
  S(R, 'plaque', '금동 아미타삼존판', '金銅阿彌陀三尊板', '7~10세기', '구리판에 금박 · 11.5×11cm', 'Plaque with the Image of Amitabha Triad', '1987.59', '두드려 새긴 손바닥만 한 법당');
  V(R, 'gwimyeon', '귀면 마루기와', '鬼面瓦', '7~8세기', TNM, '흙을 구운 기와', 'Ridge-end tile with demon face design, excavated from former temple site of Gapsansa temple, Gyeongju, Korea, Unified Silla dynasty, 600s-700s AD, clay - Tokyo National Museum - Tokyo, Japan - DSC08268.jpg', '지붕을 지키는 얼굴');

  V(D, 'cart', '수레바퀴 달린 뿔잔', '車輪附角杯', '5~6세기', AAM, '가야 토기', 'Cup with two wheels, Korea, Three Kingdoms period, Gaya Foundation, c. 400-562 AD, stoneware, Asian Art Museum SF - DSC08689.jpg', '저승길로 굴러가는 잔');
  V(R, 'ear1', '신라 굵은고리 금귀걸이', '金製耳飾', '6세기', TNM, '금', 'Earring, Korea, Three Kingdoms period (Silla), 500s AD - Tokyo National Museum - Tokyo, Japan - DSC08126.jpg', '금 알갱이로 수놓은 구슬');
  V(R, 'ear2', '창녕 금귀걸이', '昌寧 金製耳飾', '6세기', TNM, '금 · 창녕 출토로 전함', 'Earrings, attributed to Changnyeong, Korea, Three Kingdoms period, 500s AD, gold - Tokyo National Museum - Tokyo, Japan - DSC08133.jpg', '굵은 고리와 나뭇잎 드리개');
  V(R, 'ear3', '가야 금귀걸이', '伽倻 金製耳飾', '5~6세기', TNM, '금', 'Earrings, Korea, Three Kingdoms period (Gaya), 400s-500s AD - Tokyo National Museum - Tokyo, Japan - DSC08120.jpg', '가늘고 긴 금빛 드리개');
  V(D, 'bird', '새 모양 토기', '鳥形土器', '5세기', TNM, '신라 토기', 'Waterfowl-shaped vessel, Korea, Three Kingdoms period (Silla), 400s AD, ceramic - Tokyo National Museum - Tokyo, Japan - DSC08098.jpg', '고개를 돌린 물새');
  V(D, 'stand', '뿔잔 받침', '角杯臺', '5~6세기', TNM, '신라 토기', 'Stand for horn-shaped cups, Korea, Three Kingdoms period (Silla), 400s-500s AD, ceramic - Tokyo National Museum - Tokyo, Japan - DSC08164.jpg', '뿔잔을 꽂아 두는 대');
  V(D, 'horse', '말 모양 토기', '馬形土器', '5세기', TNM, '신라 토기 · 창녕 출토로 전함', 'Horse-shaped vessel, attributed to Changnyeong, Korea, Three Kingdoms period (Silla), 400s AD, ceramic, view 1 - Tokyo National Museum - Tokyo, Japan - DSC08108.jpg', '안장을 얹은 말');
  V(R, 'fish', '은제 물고기 허리띠 드리개', '銀製魚形腰佩', '6세기', AAM, '은', 'Girdle pendant in the shape of a fish, Korea, Three Kingdoms period, Old Silla kingdom, c. 500-600 AD, silver, Asian Art Museum SF - DSC08703.jpg', '허리에서 흔들리던 물고기');
  T(R, 'seated', '돌 석가여래좌상', '石造釋迦如來坐像', '6~7세기', '돌 · 높이 11.4cm', 'Seated Sakyamuni Buddha', '1987.188', '손안에 드는 부처');
  T(R, 'gogok', '곱은옥', '曲玉', '5세기', '옥 · 8×4.9cm', 'Comma-shaped Jade', '1917.1057', '금관에 매달던 초록 구슬');
})();

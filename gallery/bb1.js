// 성경 작품 첫 묶음: 창세기부터 요한계시록까지, 성경 이야기 차례. 긴 해설과 상식은 bb1-text.js 에 있다.
(() => {
  const DOCS = 'https://commons.wikimedia.org/wiki/File:';
  const A = (cat, id, title, en, by, year, where, spec, file, hook) =>
    window.WORKS.push({ id: 'b-' + id, cat, region: 'west', pack: 'bb1', title, en, by, year, where, spec, file,
      ref: DOCS + encodeURIComponent(file.replace(/ /g, '_')), hook, story: [], look: [] });

  // ── 구약 ──
  A('painting', 'eden', '낙원에서의 추방', 'Expulsion from the Garden of Eden', '마사초', '1425년 무렵', '피렌체 산타 마리아 델 카르미네 성당', '프레스코', 'Cappella brancacci, Cacciata di Adamo ed Eva (restaurato), Masaccio.jpg', '울며 낙원을 나서는 두 사람');
  A('painting', 'adameve', '아담과 하와', 'Adam and Eve', '알브레히트 뒤러', '1507', '마드리드 프라도 미술관', '패널에 유채 · 두 폭', 'Albrecht Dürer - Adam and Eve (Prado) 2FXD.jpg', '열매를 든 첫 사람들');
  A('painting', 'ark', '노아의 방주', "Noah's Ark", '에드워드 힉스', '1846', '필라델피아 미술관', '캔버스에 유채', "Edward Hicks, American - Noah's Ark - Google Art Project.jpg", '줄지어 방주에 오르는 짐승들');
  A('painting', 'deluge', '대홍수', 'The Deluge', '귀스타브 도레', '1866', '『도레 성서』 삽화', '판화', 'Gustave Doré - The Holy Bible - Plate I, The Deluge.jpg', '마지막 바위 위의 사람들');
  A('painting', 'babel', '바벨탑', 'The Tower of Babel', '피터르 브뤼헐', '1563', '빈 미술사 박물관', '패널에 유채', 'Pieter Bruegel the Elder - The Tower of Babel (Vienna) - Google Art Project - edited.jpg', '하늘에 닿으려다 멈춘 탑');
  A('painting', 'isaac', '이삭의 희생', 'The Sacrifice of Isaac', '카라바조', '1603년 무렵', '피렌체 우피치 미술관', '캔버스에 유채', 'Sacrifice of Isaac-Caravaggio (Uffizi).jpg', '칼을 붙잡는 천사의 손');
  A('painting', 'ladder', '야곱의 사다리', "Jacob's Ladder", '윌리엄 블레이크', '1800년 무렵', '런던 영국박물관', '종이에 펜과 수채', 'Blake jacobsladder.jpg', '나선으로 하늘에 이르는 계단');
  A('painting', 'jacob', '천사와 씨름하는 야곱', 'Jacob Wrestling with the Angel', '렘브란트', '1659년 무렵', '베를린 국립회화관', '캔버스에 유채', 'Rembrandt - Jacob Wrestling with the Angel - Google Art Project.jpg', '씨름인지 포옹인지');
  A('painting', 'tablets', '십계명 돌판을 든 모세', 'Moses with the Ten Commandments', '렘브란트', '1659', '베를린 국립회화관', '캔버스에 유채', 'Rembrandt - Moses with the Ten Commandments - Google Art Project.jpg', '두 팔로 치켜든 돌판');
  A('relic', 'moses', '모세상', 'Moses', '미켈란젤로', '1515년 무렵', '로마 산 피에트로 인 빈콜리 성당', '대리석', "'Moses' by Michelangelo JBU160.jpg", '뿔 달린 예언자의 눈빛');
  A('painting', 'samson', '삼손과 들릴라', 'Samson and Delilah', '페테르 파울 루벤스', '1610년 무렵', '런던 내셔널 갤러리', '패널에 유채', 'Samson and Delilah by Rubens.jpg', '잠든 장사의 머리카락');
  A('painting', 'ruth', '여름, 룻과 보아스', 'Summer (Ruth and Boaz)', '니콜라 푸생', '1660–1664', '파리 루브르 박물관', '캔버스에 유채', "Nicolas Poussin - L'Été ou Ruth et Booz.jpg", '밀밭에서의 만남');
  A('painting', 'goliath', '골리앗의 머리를 든 다윗', 'David with the Head of Goliath', '카라바조', '1610년 무렵', '로마 보르게세 미술관', '캔버스에 유채', 'David with the Head of Goliath-Caravaggio (1610).jpg', '이긴 소년의 슬픈 눈');
  A('painting', 'solomon', '솔로몬의 재판', 'The Judgment of Solomon', '니콜라 푸생', '1649', '파리 루브르 박물관', '캔버스에 유채', 'Le Jugement de Salomon - 1649 - Nicolas Poussin - Louvre - INV 7277 ; MR 2316.jpg', '두 어머니와 한 아이');
  A('painting', 'belshazzar', '벨사살의 잔치', "Belshazzar's Feast", '렘브란트', '1636–1638년 무렵', '런던 내셔널 갤러리', '캔버스에 유채', 'Rembrandt-Belsazar.jpg', '벽에 나타난 글씨');
  A('painting', 'daniel', '사자 굴의 다니엘', "Daniel in the Lions' Den", '페테르 파울 루벤스', '1615년 무렵', '워싱턴 국립미술관', '캔버스에 유채', "Sir Peter Paul Rubens - Daniel in the Lions' Den - Google Art Project.jpg", '실물 크기의 사자들');
  A('painting', 'jonah', '요나와 고래', 'Jonah and the Whale', '피터르 라스트만', '1621', '뒤셀도르프 쿤스트팔라스트 미술관', '패널에 유채', 'Pieter Lastman - Jonah and the Whale - Google Art Project.jpg', '물고기 입에서 튀어나온 예언자');
  A('painting', 'judith', '홀로페르네스의 목을 베는 유디트', 'Judith Beheading Holofernes', '카라바조', '1599년 무렵', '로마 바르베리니 궁 국립고전회화관', '캔버스에 유채', 'Judith Beheading Holofernes - Caravaggio.jpg', '망설임과 결단의 얼굴');
  A('relic', 'gates', '천국의 문', 'Gates of Paradise', '로렌초 기베르티', '1425–1452', '피렌체 두오모 오페라 박물관 (원작)', '금박 청동 부조', 'Lorenzo ghiberti, porta del paradiso, 1425-52, 00.JPG', '열 칸에 담은 구약 이야기');

  // ── 예수의 탄생과 어린 시절 ──
  A('painting', 'annunciation', '수태고지', 'Annunciation', '레오나르도 다빈치', '1472년 무렵', '피렌체 우피치 미술관', '패널에 유채와 템페라', 'Leonardo da Vinci - Annunciazione - Google Art Project.jpg', '정원에 내려앉은 천사');
  A('painting', 'annangelico', '수태고지 (산 마르코)', 'Annunciation', '프라 안젤리코', '1440년대', '피렌체 산 마르코 수도원', '프레스코', 'Fra Angelico - The Annunciation - WGA00555.jpg', '계단 끝에서 만나는 고요');
  A('design', 'nativitymini', '예수 탄생 (베리 공의 기도서)', 'The Nativity, Très Riches Heures', '랭부르 형제', '1416년 이전', '샹티이 콩데 미술관', '양피지 채색 필사본', 'Folio 44v - The Nativity.jpg', '손바닥만 한 성탄');
  A('painting', 'shepherds', '목자들의 경배', 'Adoration of the Shepherds', '헤리트 판 혼트호르스트', '1622', '그라이프스발트 포메른 주립박물관', '캔버스에 유채', 'Gerard van Honthorst - Adoration of the Shepherds (1622).jpg', '아기에게서 나오는 빛');
  A('painting', 'magi', '동방박사의 경배', 'Adoration of the Magi', '젠틸레 다 파브리아노', '1423', '피렌체 우피치 미술관', '패널에 템페라', 'Gentile da Fabriano - Adorazione dei Magi - Google Art Project.jpg', '금빛으로 밀려오는 행렬');
  A('painting', 'mystic', '신비의 탄생', 'Mystic Nativity', '산드로 보티첼리', '1500', '런던 내셔널 갤러리', '캔버스에 유채', 'Mystic Nativity, Sandro Botticelli.jpg', '춤추는 천사들의 성탄');
  A('painting', 'sistinemadonna', '시스티나 성모', 'Sistine Madonna', '라파엘로', '1512–1513년 무렵', '드레스덴 옛 거장 회화관', '캔버스에 유채', 'RAFAEL - Madonna Sixtina (Gemäldegalerie Alter Meister, Dresden, 1513-14. Óleo sobre lienzo, 265 x 196 cm).jpg', '구름 위를 걸어 나오는 어머니');
  A('painting', 'carpenter', '부모의 집에 있는 그리스도', 'Christ in the House of His Parents', '존 에버렛 밀레이', '1849–1850', '런던 테이트 브리튼', '캔버스에 유채', "John Everett Millais - Christ in the House of His Parents (`The Carpenter's Shop') - Google Art Project.jpg", '목공소의 어린 예수');

  // ── 예수의 생애 ──
  A('painting', 'baptism', '예수의 세례', 'The Baptism of Christ', '베로키오와 레오나르도 다빈치', '1475년 무렵', '피렌체 우피치 미술관', '패널에 유채와 템페라', 'Andrea del Verrocchio, Leonardo da Vinci - Baptism of Christ - Uffizi.jpg', '제자가 그린 천사 하나');
  A('painting', 'cana', '가나의 혼인 잔치', 'The Wedding at Cana', '파올로 베로네세', '1563', '파리 루브르 박물관', '캔버스에 유채', 'Paolo Veronese 008.jpg', '벽 하나를 채운 잔치');
  A('painting', 'storm', '갈릴리 바다의 폭풍', 'Christ in the Storm on the Sea of Galilee', '렘브란트', '1633', '도난 (전 이사벨라 스튜어트 가드너 박물관)', '캔버스에 유채', 'Rembrandt Christ in the Storm on the Lake of Galilee.jpg', '사라진 그림 속의 풍랑');
  A('painting', 'prodigal', '돌아온 탕자', 'The Return of the Prodigal Son', '렘브란트', '1668년 무렵', '상트페테르부르크 에르미타주 미술관', '캔버스에 유채', 'Rembrandt Harmensz van Rijn - Return of the Prodigal Son - Google Art Project.jpg', '등을 감싸는 두 손');
  A('painting', 'transfiguration', '그리스도의 변모', 'The Transfiguration', '라파엘로', '1516–1520', '바티칸 회화관', '패널에 유채', 'Transfigurazione (Raffaello) September 2015-1a.jpg', '산 위의 빛과 산 아래의 소란');

  // ── 수난과 부활 ──
  A('painting', 'agony', '동산에서의 고뇌', 'The Agony in the Garden', '안드레아 만테냐', '1455년 무렵', '런던 내셔널 갤러리', '패널에 템페라', 'Mantegna, Andrea - Agony in the Garden - National Gallery, London.jpg', '제자들이 잠든 밤');
  A('painting', 'judaskiss', '유다의 입맞춤', 'Kiss of Judas', '조토', '1305년 무렵', '파도바 스크로베니 예배당', '프레스코', 'Giotto - Scrovegni - -31- - Kiss of Judas.jpg', '마주친 두 눈');
  A('painting', 'crucified', '십자가의 그리스도', 'Christ Crucified', '디에고 벨라스케스', '1632년 무렵', '마드리드 프라도 미술관', '캔버스에 유채', 'Cristo crucificado.jpg', '어둠 앞의 고요');
  A('painting', 'descent', '십자가에서 내리심', 'Descent from the Cross', '로히어르 판 데르 베이던', '1443년 이전', '마드리드 프라도 미술관', '패널에 유채', 'El Descendimiento, by Rogier van der Weyden, from Prado in Google Earth.jpg', '아들과 어머니의 같은 몸짓');
  A('relic', 'pieta', '피에타', 'Pietà', '미켈란젤로', '1498–1499', '바티칸 성 베드로 대성당', '대리석', "Michelangelo's Pieta 5450 cut out black.jpg", '젊은 어머니의 무릎');
  A('painting', 'lament', '죽은 그리스도를 애도함', 'Lamentation of Christ', '안드레아 만테냐', '1480년 무렵', '밀라노 브레라 미술관', '캔버스에 템페라', 'Andrea Mantegna - The Lamentation over the Dead Christ - WGA13981.jpg', '발치에서 본 죽음');
  A('painting', 'resurrection', '그리스도의 부활', 'The Resurrection', '피에로 델라 프란체스카', '1460년대', '산세폴크로 시립미술관', '프레스코', 'Piero della Francesca - Resurrection - WGA17609.jpg', '잠든 병사 위로 일어서다');
  A('painting', 'emmaus', '엠마오의 저녁 식사', 'Supper at Emmaus', '카라바조', '1601', '런던 내셔널 갤러리', '캔버스에 유채', '1602-3 Caravaggio,Supper at Emmaus National Gallery, London.jpg', '알아본 순간');
  A('painting', 'thomas', '의심하는 토마스', 'The Incredulity of Saint Thomas', '카라바조', '1602년 무렵', '포츠담 상수시 회화관', '캔버스에 유채', 'The Incredulity of Saint Thomas-Caravaggio (1601-2).jpg', '상처에 넣은 손가락');

  // ── 교회와 마지막 때 ──
  A('painting', 'pentecost', '성령 강림', 'Pentecost', '엘 그레코', '1600년 무렵', '마드리드 프라도 미술관', '캔버스에 유채', 'El Greco 006.jpg', '머리마다 내려앉은 불꽃');
  A('painting', 'paul', '다마스쿠스로 가는 길의 회심', 'Conversion on the Way to Damascus', '카라바조', '1600–1601', '로마 산타 마리아 델 포폴로 성당', '캔버스에 유채', 'Conversion on the Way to Damascus-Caravaggio (c.1600-1).jpg', '말에서 떨어진 사람');
  A('painting', 'riders', '묵시록의 네 기사', 'The Four Horsemen of the Apocalypse', '알브레히트 뒤러', '1498', '『요한계시록』 목판화 연작', '목판화', 'Durer Revelation Four Riders.jpg', '한꺼번에 내달리는 네 기사');
  A('painting', 'wrath', '진노의 큰 날', 'The Great Day of His Wrath', '존 마틴', '1851–1853', '런던 테이트 브리튼', '캔버스에 유채', 'John Martin - The Great Day of His Wrath - Google Art Project.jpg', '뒤집히는 산과 도시');
  A('painting', 'lastjudgment', '최후의 심판', 'The Last Judgment', '미켈란젤로', '1536–1541', '바티칸 시스티나 예배당', '프레스코', 'Last Judgement (Michelangelo).jpg', '벽 전체가 움직이는 심판');
  A('painting', 'ghent', '겐트 제단화', 'Ghent Altarpiece', '후베르트와 얀 반 에이크', '1432', '벨기에 겐트 성 바보 대성당', '패널에 유채', 'Lamgods open.jpg', '어린 양을 향한 행렬');

  // ── 모자이크·스테인드글라스·필사본 ──
  A('design', 'goodshepherd', '선한 목자 모자이크', 'The Good Shepherd', '라벤나의 장인들', '5세기', '라벤나 갈라 플라치디아 영묘', '모자이크', 'Meister des Mausoleums der Galla Placidia in Ravenna 002.jpg', '양 떼 사이의 젊은 목자');
  A('design', 'deesis', '데이시스 모자이크의 그리스도', 'Christ of the Deësis', '비잔티움의 장인들', '13세기', '이스탄불 아야 소피아', '모자이크', 'Christ Pantocrator Deesis mosaic Hagia Sophia.jpg', '금빛 속의 눈길');
  A('design', 'chartres', '아름다운 유리창의 성모', 'Notre-Dame de la Belle Verrière', '샤르트르의 유리 장인들', '12–13세기', '샤르트르 대성당', '스테인드글라스', 'Chartres - cathédrale - ND de la belle verrière.JPG', '파란 빛의 성모');
  A('design', 'saintechapelle', '생트샤펠의 색유리', 'Sainte-Chapelle Windows', '파리의 유리 장인들', '1240년대', '파리 생트샤펠', '스테인드글라스', 'Sainte Chapelle Interior Stained Glass.jpg', '유리로 지은 성경');
  A('design', 'kells', '켈스의 서, 키 로 장', 'Book of Kells, Chi Rho page', '켈트 수도사들', '800년 무렵', '더블린 트리니티 칼리지', '양피지 채색 필사본', 'KellsFol034rChiRhoMonogram.jpg', '두 글자로 채운 한 쪽');
  A('design', 'lindisfarne', '린디스판 복음서, 마태복음 첫 장', 'Lindisfarne Gospels, Matthew incipit', '이드프리스 주교 (전)', '700년 무렵', '런던 영국도서관', '양피지 채색 필사본', 'LindisfarneFol27rIncipitMatt.jpg', '글자가 무늬가 되다');
  // '성경' 분류에 드는 작품을 성경 이야기 차례로. 처음부터 있던 다섯 점도 함께 넣는다
  [['adam', '창세기 1장 26~27절'], ['garden', '창세기 2장'], ['b-adameve', '창세기 3장 1~6절'], ['b-eden', '창세기 3장 23~24절'],
   ['b-ark', '창세기 6~7장'], ['b-deluge', '창세기 7장'], ['b-babel', '창세기 11장 1~9절'], ['b-isaac', '창세기 22장 1~14절'],
   ['b-ladder', '창세기 28장 10~17절'], ['b-jacob', '창세기 32장 24~30절'], ['b-tablets', '출애굽기 32장 · 34장'], ['b-moses', '출애굽기 34장 29~35절'],
   ['b-samson', '사사기 16장'], ['b-ruth', '룻기 2장'], ['b-goliath', '사무엘상 17장'], ['david', '사무엘상 17장'], ['b-solomon', '열왕기상 3장 16~28절'],
   ['b-belshazzar', '다니엘 5장'], ['b-daniel', '다니엘 6장'], ['b-jonah', '요나 1~2장'], ['b-judith', '유딧기 13장 (외경)'], ['b-gates', '창세기 ~ 열왕기상'],
   ['b-annunciation', '누가복음 1장 26~38절'], ['b-annangelico', '누가복음 1장 38절'], ['b-nativitymini', '누가복음 2장 1~20절'], ['b-shepherds', '누가복음 2장 8~20절'],
   ['b-magi', '마태복음 2장 1~12절'], ['b-mystic', '누가복음 2장 14절'], ['b-sistinemadonna', '누가복음 1장 48절'], ['b-carpenter', '누가복음 2장 39~52절'],
   ['b-baptism', '마태복음 3장 13~17절'], ['matthew', '마태복음 9장 9절'], ['b-cana', '요한복음 2장 1~11절'], ['b-storm', '마가복음 4장 35~41절'],
   ['b-prodigal', '누가복음 15장 11~32절'], ['b-transfiguration', '마태복음 17장 1~20절'], ['supper', '마태복음 26장 20~29절'], ['b-agony', '마태복음 26장 36~46절'],
   ['b-judaskiss', '마태복음 26장 47~56절'], ['b-crucified', '요한복음 19장 17~30절'], ['b-descent', '요한복음 19장 38~42절'], ['b-pieta', '요한복음 19장 25~42절'],
   ['b-lament', '요한복음 19장 38~42절'], ['b-resurrection', '마태복음 28장 1~10절'], ['b-emmaus', '누가복음 24장 13~35절'], ['b-thomas', '요한복음 20장 24~29절'],
   ['b-pentecost', '사도행전 2장 1~13절'], ['b-paul', '사도행전 9장 1~19절'], ['b-goodshepherd', '요한복음 10장 11절'], ['b-deesis', '요한계시록 1장 8절'],
   ['b-chartres', '마태복음 4장 · 요한복음 2장'], ['b-saintechapelle', '창세기 ~ 요한계시록'], ['b-kells', '마태복음 1장 18절'], ['b-lindisfarne', '마태복음 1장 1절'],
   ['b-riders', '요한계시록 6장 1~8절'], ['b-wrath', '요한계시록 6장 12~17절'], ['b-lastjudgment', '마태복음 25장 31~46절'], ['b-ghent', '요한계시록 7장 9~17절']
  ].forEach(([id, verse], i) => {
    const w = window.WORKS.find((x) => x.id === id);
    if (w) { w.bible = i + 1; w.verse = verse; }
  });
})();

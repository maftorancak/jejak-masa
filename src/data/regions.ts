import type { IndonesianRegion } from '../types/world.ts';

export interface RegionProfile {
  label: string;
  blurb: string;
  cities: string[];
  male: string[];
  female: string[];
  family: string[];
  /** Panggilan keluarga di dalam narasi. */
  terms: { ibu: string; ayah: string; nenek: string; kakek: string };
  /** `{kota}` diganti dengan kota asal tokoh. */
  birth: string;
  home: string[];
  school: string[];
  teen: string[];
  tradition: string[];
}

export const REGIONS: Record<IndonesianRegion, RegionProfile> = {
  jawa: {
    label: 'Jawa',
    blurb: 'Hangat, unggah-ungguh, selamatan & pasar pagi',
    cities: ['Yogyakarta', 'Semarang', 'Solo', 'Surabaya'],
    male: ['Bambang', 'Slamet', 'Joko', 'Agus', 'Wahyu', 'Seno', 'Bayu', 'Danang'],
    female: ['Sri', 'Endang', 'Lestari', 'Wulan', 'Ratih', 'Sekar', 'Ningsih', 'Dyah'],
    family: ['Wibowo', 'Santoso', 'Prasetyo', 'Nugroho', 'Hartono', 'Kusumo'],
    terms: { ibu: 'Ibu', ayah: 'Bapak', nenek: 'Mbah Putri', kakek: 'Mbah Kakung' },
    birth: 'Kamu lahir di {kota}. Tetangga datang membawa beras dan gula, dan Mbah Putri sudah sibuk menyiapkan bubur merah putih untuk selamatan namamu. "Cah bagus, cah ayu," bisiknya.',
    home: [
      'Pagi di rumah dimulai dengan sapu lidi di halaman dan bau tempe goreng. Ibu mengajarimu menerima barang dengan tangan kanan.',
      'Kamu diajak Ibu ke pasar pagi. Mbok penjual jajan menyelipkan sepotong klepon ke tanganmu, dan kamu belajar bilang "matur nuwun".',
      'Menjelang magrib Bapak memanggilmu pulang. Di teras, Mbah Kakung bercerita soal Punakawan sampai matamu berat.',
    ],
    school: [
      'Di sekolah, kamu belajar kapan memakai ngoko dan kapan krama. Sekali salah, seisi kelas tertawa, lalu gurumu membetulkan dengan sabar.',
      'Pulang sekolah kamu dan teman-teman mampir ke warung wedang. Uang saku habis untuk es, pulangnya jalan kaki.',
      'Sekolahmu berlatih karawitan. Giliranmu memukul saron, telat setengah ketukan, dan semua menoleh.',
    ],
    teen: [
      'Kamu mulai sering nongkrong sampai malam. Ibu tidak marah, hanya bertanya pelan, "Wis mangan durung?" Itu lebih ampuh.',
      'Ada hajatan di kampung. Kamu kebagian sinoman, mengantar piring sambil membungkuk di depan para sesepuh.',
      'Seseorang di kelas membuatmu betah lewat gang yang lebih jauh. Kamu pura-pura tidak tahu kenapa.',
    ],
    tradition: [
      'Lebaran di {kota}. Kamu sungkem pada orang tua; kata maafnya pendek, air matanya panjang.',
      'Keluarga menggelar selamatan. Tumpeng dipotong, doa dibacakan, dan tetangga pulang membawa berkat.',
      'Menjelang puasa, keluarga nyekar ke makam leluhur. Bunga ditabur, nama-nama lama disebut lagi.',
      'Malam satu Suro, kampung lebih sunyi dari biasanya. Orang-orang berjaga sambil menimbang setahun yang lewat.',
    ],
  },
  sunda: {
    label: 'Sunda',
    blurb: 'Sejuk priangan, someah, angklung & lalapan',
    cities: ['Bandung', 'Garut', 'Tasikmalaya', 'Bogor'],
    male: ['Asep', 'Dadang', 'Ujang', 'Cecep', 'Deden', 'Iwan', 'Gilang', 'Rizki'],
    female: ['Euis', 'Neneng', 'Lilis', 'Entin', 'Teti', 'Nining', 'Neng Ayu', 'Rini'],
    family: ['Permana', 'Kurnia', 'Sutisna', 'Hidayat', 'Sudrajat', 'Somantri'],
    terms: { ibu: 'Emak', ayah: 'Abah', nenek: 'Nini', kakek: 'Aki' },
    birth: 'Kamu lahir di {kota}, pada pagi yang masih berkabut. Emak membungkusmu dengan samping hangat, dan Abah mengumumkan kabar itu ke tetangga dengan senyum yang tak bisa ditahan. "Kasep, geulis," kata Nini.',
    home: [
      'Udara pagi bikin napasmu berasap. Emak menyodorkan teh tawar hangat, dan di dapur sambal sudah diulek.',
      'Abah mengajakmu ke kebun. Kamu memetik lalapan, sebagian masuk keranjang, sebagian masuk mulut.',
      'Ada tamu lewat depan rumah. Emak langsung menyapa "Mangga, linggih heula," dan kamu ikut menirukannya.',
    ],
    school: [
      'Kamu mendapat satu angklung dengan satu nada. Ternyata satu nada yang terlambat bisa merusak seluruh lagu.',
      'Kakak kelas minta dipanggil Aa dan Teteh. Seminggu kemudian, mereka sudah jadi pembelamu di lapangan.',
      'Jam istirahat adalah urusan cilok dan cireng. Utang pertamamu seumur hidup: dua tusuk, pada teman sebangku.',
    ],
    teen: [
      'Kamu dan teman-teman botram di pinggir sawah: nasi liwet di atas daun pisang, tawa sampai sore.',
      'Aa dan Teteh di kampung mengajakmu latihan kesenian untuk acara tujuh belasan. Kamu datang malu-malu, pulang paling semangat.',
      'Abah bicara soal masa depan sambil menyeruput kopi. "Sok, pikirkeun," katanya, lalu memberimu waktu.',
    ],
    tradition: [
      'Munggahan tiba. Keluarga besar makan bersama sebelum puasa, dan tidak ada yang boleh pulang dengan perut kosong.',
      'Lebaran di {kota}. Ketupat, opor, dan antrean salaman yang panjang di rumah Aki dan Nini.',
      'Kampung merayakan hasil panen. Dogdog ditabuh, angklung bersahutan, anak-anak berlari di antara tumpukan padi.',
      'Sabtu sore keluarga ngaliwet di halaman. Ikan asin, sambal, dan cerita lama yang diulang lagi.',
    ],
  },
  bali: {
    label: 'Bali',
    blurb: 'Banjar, canang, Galungan & seni ukir',
    cities: ['Denpasar', 'Ubud', 'Gianyar', 'Singaraja'],
    male: ['Putu Arta', 'Made Wira', 'Nyoman Sudi', 'Ketut Rai', 'Wayan Gede', 'Kadek Yoga'],
    female: ['Luh Putu Ayu', 'Made Sari', 'Nyoman Ratih', 'Ketut Dewi', 'Wayan Suci', 'Kadek Wulan'],
    family: ['Wirawan', 'Astawa', 'Sudarma', 'Wiguna', 'Pradana', 'Mahendra'],
    terms: { ibu: 'Meme', ayah: 'Bapa', nenek: 'Dadong', kakek: 'Pekak' },
    birth: 'Kamu lahir di {kota}. Harum dupa terbawa dari sanggah keluarga, Dadong merapal doa lirih, dan orang-orang banjar sudah bertanya kamu anak keberapa, karena namamu menunggu jawabannya.',
    home: [
      'Meme duduk merangkai janur jadi canang. Kamu diberi sisa bunga dan membuat "canang" versimu sendiri.',
      'Pagi-pagi Dadong menghaturkan sesajen di halaman. Kamu mengikutinya dari sudut ke sudut, serius sekali.',
      'Pekak memahat kayu di bale. Serpihannya wangi, dan kamu dilarang memegang pahat, jadi kamu memegang semuanya yang lain.',
    ],
    school: [
      'Sepulang sekolah kamu ikut latihan menari atau megamel di banjar. Jari pegal, tetapi gendingnya terbawa sampai tidur.',
      'Teman sebangkumu juga bernama depan sama denganmu. Gurumu menyerah dan memanggil kalian dengan julukan.',
      'Kamu menonton pematung tua bekerja di pinggir jalan sepulang sekolah, sampai lupa bahwa Meme menunggu.',
    ],
    teen: [
      'Kamu resmi ikut perkumpulan muda-mudi banjar. Rapatnya lama, gotong royongnya berkeringat, pulangnya ramai-ramai.',
      'Menjelang Nyepi, pemuda banjar menyiapkan arak-arakan malam pengerupukan. Bahumu memikul bambu sampai merah.',
      'Kamu melihat tamu dari jauh berkeliling desa dan mulai membayangkan hidup di luar {kota}.',
    ],
    tradition: [
      'Galungan tiba. Penjor berdiri melengkung di sepanjang jalan, dan dapur keluarga sibuk sejak sehari sebelumnya.',
      'Nyepi. Tak ada api, tak ada bepergian. Malamnya gelap sekali, dan bintang terasa dekat.',
      'Banjar bergotong royong menyiapkan Ngaben seorang tetua. Duka dikerjakan bersama, tidak dipikul sendirian.',
      'Odalan di pura. Kebaya dan udeng dikenakan, gebogan dijunjung, gamelan mengalun sampai malam.',
    ],
  },
  papua: {
    label: 'Timur (Papua)',
    blurb: 'Laut & pegunungan, solidaritas, bakar batu',
    cities: ['Jayapura', 'Merauke', 'Sorong', 'Manokwari'],
    male: ['Yosep', 'Markus', 'Yakob', 'Frans', 'Melky', 'Obed', 'Nataniel', 'Alberth'],
    female: ['Yuliana', 'Dorce', 'Maria', 'Merry', 'Agustina', 'Yohana', 'Ribka', 'Beatrix'],
    family: ['Rumbiak', 'Wanggai', 'Kambu', 'Mandacan', 'Gebze', 'Wenda', 'Kogoya'],
    terms: { ibu: 'Mama', ayah: 'Bapa', nenek: 'Nene', kakek: 'Tete' },
    birth: 'Kamu lahir di {kota}, antara bau asin laut dan hijau gunung. Mace dan pace sebelah rumah datang menjenguk, dan Mama tersenyum mendengar tangismu. "Ko kuat sekali," kata Tete.',
    home: [
      'Mama mengaduk papeda dengan dua batang kayu, memutarnya cepat. Ko melongo setiap kali gumpalan itu terangkat.',
      'Sore di pantai, Bapa memperbaiki jaring. Ko diberi ujung tali dan merasa sudah jadi nelayan.',
      'Tete bercerita tentang gunung, cendrawasih, dan leluhur. Sa mau dengar lagi, katamu, padahal mata sudah tertutup.',
    ],
    school: [
      'Jalan ke sekolah jauh. Ko dan kawan-kawan berangkat ramai-ramai, sepatu kadang dijinjing supaya tidak basah.',
      'Di lapangan, bola plastik jadi urusan serius. Sa oper, ko tembak, gawangnya dua sandal.',
      'Ada kawan lupa bawa bekal. Tanpa disuruh, ubi di tanganmu sudah terbelah dua.',
    ],
    teen: [
      'Malam minggu gitar dan ukulele keluar. Kawan-kawan bernyanyi di bawah pohon, suaramu ikut menemukan tempatnya.',
      'Ko mulai bantu Bapa cari nafkah. Pulang dengan badan pegal, tetapi dipanggil "pace kecil" rasanya bangga.',
      'Ada acara kampung. Ko ikut yospan sampai kaki lupa capek dan seseorang di barisan depan terus menoleh.',
    ],
    tradition: [
      'Pesta bakar batu digelar. Batu dipanaskan, ubi dan daun ditimbun, lalu semua makan dari rezeki yang sama.',
      'Desember di {kota}. Lampu kecil, kue buatan Mama, dan pintu rumah terbuka untuk siapa saja.',
      'Seorang kerabat menikah. Satu kampung ikut menanggung; tra ada yang bilang itu urusan orang lain.',
      'Keluarga naik perahu menengok saudara di seberang teluk. Lumba-lumba menyusul, dan Bapa pura-pura tidak kagum.',
    ],
  },
};

export const REGION_IDS = Object.keys(REGIONS) as IndonesianRegion[];

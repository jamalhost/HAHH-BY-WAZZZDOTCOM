import { Difficulty, Question } from '../../../types';
import { makeQuestion, makeRng } from '../massive5000/utils';

type VocabItem = [en: string, id: string, pos: 'kata benda' | 'kata kerja' | 'kata sifat' | 'kata keterangan', diff: Difficulty];

const VOCAB_BANK: VocabItem[] = [
  // Everyday Nouns
  ['Airport', 'Bandara', 'kata benda', 'mudah'],
  ['Library', 'Perpustakaan', 'kata benda', 'mudah'],
  ['Hospital', 'Rumah sakit', 'kata benda', 'mudah'],
  ['Kitchen', 'Dapur', 'kata benda', 'mudah'],
  ['Window', 'Jendela', 'kata benda', 'mudah'],
  ['Mirror', 'Cermin', 'kata benda', 'mudah'],
  ['Bridge', 'Jembatan', 'kata benda', 'mudah'],
  ['Market', 'Pasar', 'kata benda', 'mudah'],
  ['Island', 'Pulau', 'kata benda', 'mudah'],
  ['Forest', 'Hutan', 'kata benda', 'mudah'],
  ['River', 'Sungai', 'kata benda', 'mudah'],
  ['Mountain', 'Gunung', 'kata benda', 'mudah'],
  ['Cloud', 'Awan', 'kata benda', 'mudah'],
  ['Storm', 'Badai', 'kata benda', 'mudah'],
  ['Shadow', 'Bayangan', 'kata benda', 'sedang'],
  ['Rainbow', 'Pelangi', 'kata benda', 'mudah'],
  ['Village', 'Desa', 'kata benda', 'mudah'],
  ['Neighbor', 'Tetangga', 'kata benda', 'mudah'],
  ['Schedule', 'Jadwal', 'kata benda', 'sedang'],
  ['Receipt', 'Struk pembayaran', 'kata benda', 'sedang'],
  ['Luggage', 'Bagasi', 'kata benda', 'sedang'],
  ['Passport', 'Paspor', 'kata benda', 'mudah'],
  ['Ticket', 'Tiket', 'kata benda', 'mudah'],
  ['Harbor', 'Pelabuhan', 'kata benda', 'sedang'],
  ['Station', 'Stasiun', 'kata benda', 'mudah'],
  ['Traffic', 'Lalu lintas', 'kata benda', 'mudah'],
  ['Sidewalk', 'Trotoar', 'kata benda', 'sedang'],
  ['Crossroad', 'Persimpangan', 'kata benda', 'sedang'],
  ['Ceiling', 'Langit-langit rumah', 'kata benda', 'sedang'],
  ['Staircase', 'Tangga', 'kata benda', 'sedang'],
  ['Curtain', 'Gorden', 'kata benda', 'sedang'],
  ['Pillow', 'Bantal', 'kata benda', 'mudah'],
  ['Blanket', 'Selimut', 'kata benda', 'mudah'],
  ['Towel', 'Handuk', 'kata benda', 'mudah'],
  ['Drawer', 'Laci', 'kata benda', 'sedang'],
  ['Cupboard', 'Lemari makan', 'kata benda', 'sedang'],
  ['Fork', 'Garpu', 'kata benda', 'mudah'],
  ['Spoon', 'Sendok', 'kata benda', 'mudah'],
  ['Knife', 'Pisau', 'kata benda', 'mudah'],
  ['Plate', 'Piring', 'kata benda', 'mudah'],
  ['Kettle', 'Ketel air', 'kata benda', 'sedang'],
  ['Apron', 'Celemek', 'kata benda', 'sedang'],
  ['Recipe', 'Resep masakan', 'kata benda', 'sedang'],
  ['Ingredient', 'Bahan masakan', 'kata benda', 'sedang'],
  ['Flavor', 'Rasa', 'kata benda', 'mudah'],
  ['Dessert', 'Makanan penutup', 'kata benda', 'sedang'],
  ['Bakery', 'Toko roti', 'kata benda', 'mudah'],
  ['Grocery', 'Bahan kebutuhan pokok', 'kata benda', 'sedang'],
  ['Wallet', 'Dompet', 'kata benda', 'mudah'],
  ['Currency', 'Mata uang', 'kata benda', 'sedang'],
  ['Salary', 'Gaji', 'kata benda', 'sedang'],
  ['Discount', 'Potongan harga', 'kata benda', 'mudah'],
  ['Invoice', 'Faktur tagihan', 'kata benda', 'sulit'],
  ['Budget', 'Anggaran', 'kata benda', 'sedang'],
  ['Debt', 'Utang', 'kata benda', 'sedang'],
  ['Profit', 'Keuntungan', 'kata benda', 'sedang'],
  ['Customer', 'Pelanggan', 'kata benda', 'mudah'],
  ['Merchant', 'Pedagang', 'kata benda', 'sedang'],
  ['Warehouse', 'Gudang', 'kata benda', 'sedang'],
  ['Factory', 'Pabrik', 'kata benda', 'mudah'],
  ['Scholarship', 'Beasiswa', 'kata benda', 'sedang'],
  ['Curriculum', 'Kurikulum', 'kata benda', 'sulit'],
  ['Assignment', 'Tugas', 'kata benda', 'sedang'],
  ['Dictionary', 'Kamus', 'kata benda', 'mudah'],
  ['Notebook', 'Buku catatan', 'kata benda', 'mudah'],
  ['Scissors', 'Gunting', 'kata benda', 'mudah'],
  ['Glue', 'Lem', 'kata benda', 'mudah'],
  ['Chalkboard', 'Papan tulis kapur', 'kata benda', 'sedang'],
  ['Auditorium', 'Aula pertunjukan', 'kata benda', 'sulit'],
  ['Headmaster', 'Kepala sekolah', 'kata benda', 'sedang'],
  ['Graduation', 'Wisuda', 'kata benda', 'sedang'],
  ['Degree', 'Gelar akademik', 'kata benda', 'sedang'],
  ['Journalist', 'Wartawan', 'kata benda', 'sedang'],
  ['Architect', 'Arsitek', 'kata benda', 'mudah'],
  ['Surgeon', 'Dokter bedah', 'kata benda', 'sulit'],
  ['Pharmacist', 'Apoteker', 'kata benda', 'sulit'],
  ['Engineer', 'Insinyur', 'kata benda', 'sedang'],
  ['Carpenter', 'Tukang kayu', 'kata benda', 'sedang'],
  ['Plumber', 'Tukang ledeng', 'kata benda', 'sulit'],
  ['Tailor', 'Penjahit', 'kata benda', 'sedang'],
  ['Electrician', 'Teknisi listrik', 'kata benda', 'sulit'],
  ['Librarian', 'Pustakawan', 'kata benda', 'sedang'],
  ['Translator', 'Penerjemah', 'kata benda', 'sedang'],
  ['Refugee', 'Pengungsi', 'kata benda', 'sulit'],
  ['Citizen', 'Warga negara', 'kata benda', 'sedang'],
  ['Government', 'Pemerintah', 'kata benda', 'sedang'],
  ['Parliament', 'Parlemen', 'kata benda', 'sulit'],
  ['Constitution', 'Konstitusi', 'kata benda', 'sulit'],
  ['Democracy', 'Demokrasi', 'kata benda', 'sedang'],
  ['Witness', 'Saksi', 'kata benda', 'sulit'],
  ['Evidence', 'Bukti', 'kata benda', 'sulit'],
  ['Verdict', 'Putusan hakim', 'kata benda', 'sulit'],
  ['Contract', 'Kontrak kerja', 'kata benda', 'sedang'],
  ['Agreement', 'Kesepakatan', 'kata benda', 'sedang'],
  ['Opportunity', 'Kesempatan', 'kata benda', 'sedang'],
  ['Challenge', 'Tantangan', 'kata benda', 'mudah'],
  ['Achievement', 'Pencapaian', 'kata benda', 'sedang'],
  ['Experience', 'Pengalaman', 'kata benda', 'mudah'],
  ['Knowledge', 'Pengetahuan', 'kata benda', 'mudah'],
  ['Wisdom', 'Kebijaksanaan', 'kata benda', 'sulit'],
  ['Courage', 'Keberanian', 'kata benda', 'sedang'],
  ['Patience', 'Kesabaran', 'kata benda', 'sedang'],
  ['Honesty', 'Kejujuran', 'kata benda', 'sedang'],
  ['Curiosity', 'Rasa ingin tahu', 'kata benda', 'sulit'],
  ['Gratitude', 'Rasa syukur', 'kata benda', 'sulit'],
  ['Freedom', 'Kebebasan', 'kata benda', 'mudah'],
  ['Justice', 'Keadilan', 'kata benda', 'sedang'],
  ['Peace', 'Kedamaian', 'kata benda', 'mudah'],
  ['Conflict', 'Konflik', 'kata benda', 'sedang'],
  ['Disaster', 'Bencana', 'kata benda', 'sedang'],
  ['Earthquake', 'Gempa bumi', 'kata benda', 'sedang'],
  ['Flood', 'Banjir', 'kata benda', 'mudah'],
  ['Drought', 'Kekeringan', 'kata benda', 'sulit'],
  ['Volcano', 'Gunung berapi', 'kata benda', 'mudah'],
  ['Glacier', 'Gletser', 'kata benda', 'sulit'],
  ['Desert', 'Gurun pasir', 'kata benda', 'mudah'],
  ['Canyon', 'Ngarai', 'kata benda', 'sulit'],
  ['Waterfall', 'Air terjun', 'kata benda', 'mudah'],
  ['Meadow', 'Padang rumput', 'kata benda', 'sulit'],
  ['Orchard', 'Kebun buah', 'kata benda', 'sulit'],
  ['Harvest', 'Panen', 'kata benda', 'sedang'],
  ['Feather', 'Bulu burung', 'kata benda', 'sedang'],
  ['Whisker', 'Kumis kucing', 'kata benda', 'sulit'],
  ['Trunk', 'Belalai gajah', 'kata benda', 'sedang'],
  ['Turtle', 'Kura-kura', 'kata benda', 'mudah'],
  ['Whale', 'Paus', 'kata benda', 'mudah'],
  ['Dolphin', 'Lumba-lumba', 'kata benda', 'mudah'],
  ['Shark', 'Hiu', 'kata benda', 'mudah'],
  ['Octopus', 'Gurita', 'kata benda', 'mudah'],
  ['Butterfly', 'Kupu-kupu', 'kata benda', 'mudah'],
  ['Dragonfly', 'Capung', 'kata benda', 'sedang'],
  ['Mosquito', 'Nyamuk', 'kata benda', 'mudah'],
  ['Squirrel', 'Tupai', 'kata benda', 'sedang'],
  ['Hedgehog', 'Landak mini', 'kata benda', 'sulit'],
  ['Peacock', 'Burung merak', 'kata benda', 'sedang'],
  ['Owl', 'Burung hantu', 'kata benda', 'mudah'],
  ['Eagle', 'Elang', 'kata benda', 'mudah'],
  ['Penguin', 'Penguin', 'kata benda', 'mudah'],
  ['Pigeon', 'Burung merpati', 'kata benda', 'sedang'],
  ['Lizard', 'Kadal', 'kata benda', 'sedang'],
  ['Shoulder', 'Bahu', 'kata benda', 'mudah'],
  ['Elbow', 'Siku', 'kata benda', 'sedang'],
  ['Wrist', 'Pergelangan tangan', 'kata benda', 'sedang'],
  ['Ankle', 'Pergelangan kaki', 'kata benda', 'sedang'],
  ['Forehead', 'Dahi', 'kata benda', 'sedang'],
  ['Cheek', 'Pipi', 'kata benda', 'mudah'],
  ['Chin', 'Dagu', 'kata benda', 'sedang'],
  ['Throat', 'Tenggorokan', 'kata benda', 'sedang'],
  ['Stomach', 'Perut', 'kata benda', 'mudah'],
  ['Lung', 'Paru-paru', 'kata benda', 'sedang'],
  ['Brain', 'Otak', 'kata benda', 'mudah'],
  ['Muscle', 'Otot', 'kata benda', 'sedang'],
  ['Skeleton', 'Kerangka tubuh', 'kata benda', 'sedang'],
  ['Pulse', 'Denyut nadi', 'kata benda', 'sulit'],
  ['Fever', 'Demam', 'kata benda', 'mudah'],
  ['Headache', 'Sakit kepala', 'kata benda', 'mudah'],
  ['Cough', 'Batuk', 'kata benda', 'mudah'],
  ['Allergy', 'Alergi', 'kata benda', 'sedang'],
  ['Bandage', 'Perban', 'kata benda', 'sedang'],
  ['Medicine', 'Obat', 'kata benda', 'mudah'],
  ['Vaccine', 'Vaksin', 'kata benda', 'sedang'],
  ['Keyboard', 'Papan ketik', 'kata benda', 'mudah'],
  ['Database', 'Basis data', 'kata benda', 'sedang'],
  ['Password', 'Kata sandi', 'kata benda', 'mudah'],
  ['Network', 'Jaringan', 'kata benda', 'mudah'],
  ['Software', 'Perangkat lunak', 'kata benda', 'mudah'],
  ['Hardware', 'Perangkat keras', 'kata benda', 'mudah'],
  ['Folder', 'Map digital', 'kata benda', 'mudah'],
  ['Attachment', 'Lampiran', 'kata benda', 'sedang'],
  ['Bandwidth', 'Lebar pita jaringan', 'kata benda', 'sulit'],
  ['Encryption', 'Enkripsi data', 'kata benda', 'sulit'],
  ['Algorithm', 'Algoritma', 'kata benda', 'sedang'],
  ['Backup', 'Cadangan data', 'kata benda', 'sedang'],
  ['Browser', 'Peramban web', 'kata benda', 'mudah'],
  ['Username', 'Nama pengguna', 'kata benda', 'mudah'],
  ['Deadline', 'Batas waktu', 'kata benda', 'sedang'],
  ['Feedback', 'Umpan balik', 'kata benda', 'sedang'],
  ['Milestone', 'Tonggak pencapaian', 'kata benda', 'sulit'],
  ['Prototype', 'Purwarupa', 'kata benda', 'sulit'],
  ['Strategy', 'Strategi', 'kata benda', 'sedang'],
  ['Priority', 'Prioritas', 'kata benda', 'sedang'],
  ['Routine', 'Rutinitas', 'kata benda', 'sedang'],
  ['Habit', 'Kebiasaan', 'kata benda', 'mudah'],
  ['Memory', 'Ingatan', 'kata benda', 'mudah'],
  ['Silence', 'Keheningan', 'kata benda', 'sedang'],
  ['Laughter', 'Tawa', 'kata benda', 'sedang'],
  ['Whisper', 'Bisikan', 'kata benda', 'sedang'],
  ['Melody', 'Melodi', 'kata benda', 'mudah'],
  ['Rhythm', 'Irama', 'kata benda', 'sedang'],
  ['Sculpture', 'Patung pahatan', 'kata benda', 'sulit'],
  ['Painting', 'Lukisan', 'kata benda', 'mudah'],
  ['Theater', 'Teater', 'kata benda', 'mudah'],
  ['Novelist', 'Penulis novel', 'kata benda', 'sedang'],
  ['Poetry', 'Puisi', 'kata benda', 'sedang'],
  ['Chapter', 'Bab buku', 'kata benda', 'mudah'],
  ['Subtitle', 'Teks terjemahan film', 'kata benda', 'mudah'],
  ['Trophy', 'Piala', 'kata benda', 'mudah'],
  ['Stadium', 'Stadion', 'kata benda', 'mudah'],
  ['Referee', 'Wasit', 'kata benda', 'sedang'],
  ['Opponent', 'Lawan tanding', 'kata benda', 'sedang'],
  ['Victory', 'Kemenangan', 'kata benda', 'mudah'],
  ['Defeat', 'Kekalahan', 'kata benda', 'sedang'],
  ['Journey', 'Perjalanan', 'kata benda', 'mudah'],
  ['Destination', 'Tujuan perjalanan', 'kata benda', 'sedang'],
  ['Adventure', 'Petualangan', 'kata benda', 'mudah'],
  ['Compass', 'Kompas', 'kata benda', 'sedang'],
  ['Lantern', 'Lentera', 'kata benda', 'sedang'],
  ['Anchor', 'Jangkar kapal', 'kata benda', 'sulit'],
  ['Sailor', 'Pelaut', 'kata benda', 'sedang'],
  ['Shelter', 'Tempat berlindung', 'kata benda', 'sedang'],
  ['Fireplace', 'Perapian', 'kata benda', 'sedang'],
  ['Cottage', 'Pondok kecil', 'kata benda', 'sulit'],
  ['Balcony', 'Balkon', 'kata benda', 'sedang'],
  ['Fountain', 'Air mancur', 'kata benda', 'sedang'],
  ['Statue', 'Patung', 'kata benda', 'mudah'],
  ['Monument', 'Monumen', 'kata benda', 'mudah'],
  ['Cathedral', 'Katedral', 'kata benda', 'sulit'],
  ['Temple', 'Candi atau kuil', 'kata benda', 'mudah'],
  ['Palace', 'Istana', 'kata benda', 'mudah'],
  ['Castle', 'Kastel', 'kata benda', 'mudah'],
  ['Prison', 'Penjara', 'kata benda', 'mudah'],
  ['Border', 'Perbatasan', 'kata benda', 'sedang'],
  ['Century', 'Abad', 'kata benda', 'sedang'],
  ['Decade', 'Dekade sepuluh tahun', 'kata benda', 'sedang'],
  ['Midnight', 'Tengah malam', 'kata benda', 'mudah'],
  ['Sunrise', 'Matahari terbit', 'kata benda', 'mudah'],
  ['Sunset', 'Matahari terbenam', 'kata benda', 'mudah'],
  ['Dawn', 'Fajar', 'kata benda', 'sedang'],
  ['Dusk', 'Senja', 'kata benda', 'sulit'],
  ['Season', 'Musim', 'kata benda', 'mudah'],
  ['Autumn', 'Musim gugur', 'kata benda', 'sedang'],
  ['Spring', 'Musim semi', 'kata benda', 'mudah'],
  ['Winter', 'Musim dingin', 'kata benda', 'mudah'],
  ['Summer', 'Musim panas', 'kata benda', 'mudah'],
  ['Climate', 'Iklim', 'kata benda', 'sedang'],
  ['Humidity', 'Kelembapan udara', 'kata benda', 'sulit'],
  ['Temperature', 'Suhu', 'kata benda', 'sedang'],
  ['Breeze', 'Angin sepoi-sepoi', 'kata benda', 'sedang'],
  ['Thunder', 'Guntur', 'kata benda', 'mudah'],
  ['Lightning', 'Petir', 'kata benda', 'mudah'],
  ['Puddle', 'Genangan air', 'kata benda', 'sulit'],
  ['Dew', 'Embun pagi', 'kata benda', 'sulit'],
  ['Frost', 'Bunga es tipis', 'kata benda', 'sulit'],
  ['Horizon', 'Cakrawala', 'kata benda', 'sulit'],
  ['Planet', 'Planet', 'kata benda', 'mudah'],
  ['Comet', 'Komet', 'kata benda', 'sedang'],
  ['Satellite', 'Satelit', 'kata benda', 'sedang'],
  ['Telescope', 'Teleskop', 'kata benda', 'sedang'],
  ['Gravity', 'Gravitasi', 'kata benda', 'sedang'],
  ['Fuel', 'Bahan bakar', 'kata benda', 'mudah'],
  ['Battery', 'Baterai', 'kata benda', 'mudah'],
  ['Thread', 'Benang', 'kata benda', 'sedang'],
  ['Needle', 'Jarum', 'kata benda', 'sedang'],
  ['Button', 'Kancing', 'kata benda', 'mudah'],
  ['Pocket', 'Saku', 'kata benda', 'mudah'],
  ['Umbrella', 'Payung', 'kata benda', 'mudah'],
  ['Necklace', 'Kalung', 'kata benda', 'sedang'],
  ['Bracelet', 'Gelang', 'kata benda', 'sedang'],
  ['Helmet', 'Helm', 'kata benda', 'mudah'],
  ['Glove', 'Sarung tangan', 'kata benda', 'mudah'],
  ['Sock', 'Kaus kaki', 'kata benda', 'mudah'],
  ['Jacket', 'Jaket', 'kata benda', 'mudah'],
  ['Belt', 'Ikat pinggang', 'kata benda', 'mudah'],

  // Verbs
  ['Borrow', 'Meminjam', 'kata kerja', 'mudah'],
  ['Lend', 'Meminjamkan', 'kata kerja', 'sedang'],
  ['Forget', 'Melupakan', 'kata kerja', 'mudah'],
  ['Remember', 'Mengingat', 'kata kerja', 'mudah'],
  ['Forgive', 'Memaafkan', 'kata kerja', 'mudah'],
  ['Improve', 'Memperbaiki atau meningkatkan', 'kata kerja', 'sedang'],
  ['Achieve', 'Meraih', 'kata kerja', 'sedang'],
  ['Explain', 'Menjelaskan', 'kata kerja', 'mudah'],
  ['Describe', 'Menggambarkan', 'kata kerja', 'sedang'],
  ['Imagine', 'Membayangkan', 'kata kerja', 'mudah'],
  ['Compare', 'Membandingkan', 'kata kerja', 'sedang'],
  ['Measure', 'Mengukur', 'kata kerja', 'sedang'],
  ['Discover', 'Menemukan hal baru', 'kata kerja', 'sedang'],
  ['Invent', 'Menciptakan penemuan', 'kata kerja', 'sedang'],
  ['Create', 'Membuat atau berkarya', 'kata kerja', 'mudah'],
  ['Destroy', 'Menghancurkan', 'kata kerja', 'sedang'],
  ['Repair', 'Memperbaiki kerusakan', 'kata kerja', 'mudah'],
  ['Protect', 'Melindungi', 'kata kerja', 'mudah'],
  ['Prevent', 'Mencegah', 'kata kerja', 'sedang'],
  ['Avoid', 'Menghindari', 'kata kerja', 'sedang'],
  ['Ignore', 'Mengabaikan', 'kata kerja', 'sedang'],
  ['Notice', 'Menyadari atau memperhatikan', 'kata kerja', 'sedang'],
  ['Realize', 'Menyadari', 'kata kerja', 'sedang'],
  ['Promise', 'Berjanji', 'kata kerja', 'mudah'],
  ['Refuse', 'Menolak', 'kata kerja', 'sedang'],
  ['Accept', 'Menerima', 'kata kerja', 'mudah'],
  ['Agree', 'Setuju', 'kata kerja', 'mudah'],
  ['Disagree', 'Tidak setuju', 'kata kerja', 'mudah'],
  ['Support', 'Mendukung', 'kata kerja', 'mudah'],
  ['Encourage', 'Menyemangati', 'kata kerja', 'sulit'],
  ['Complain', 'Mengeluh', 'kata kerja', 'sedang'],
  ['Apologize', 'Meminta maaf', 'kata kerja', 'sedang'],
  ['Celebrate', 'Merayakan', 'kata kerja', 'mudah'],
  ['Invite', 'Mengundang', 'kata kerja', 'mudah'],
  ['Arrive', 'Tiba atau datang', 'kata kerja', 'mudah'],
  ['Depart', 'Berangkat', 'kata kerja', 'sedang'],
  ['Cancel', 'Membatalkan', 'kata kerja', 'mudah'],
  ['Postpone', 'Menunda', 'kata kerja', 'sulit'],
  ['Delay', 'Memperlambat atau menunda', 'kata kerja', 'sedang'],
  ['Prepare', 'Mempersiapkan', 'kata kerja', 'mudah'],
  ['Organize', 'Mengatur atau menata', 'kata kerja', 'sedang'],
  ['Deliver', 'Mengirim atau mengantar', 'kata kerja', 'mudah'],
  ['Receive', 'Menerima kiriman', 'kata kerja', 'mudah'],
  ['Upload', 'Mengunggah', 'kata kerja', 'mudah'],
  ['Download', 'Mengunduh', 'kata kerja', 'mudah'],
  ['Delete', 'Menghapus', 'kata kerja', 'mudah'],
  ['Replace', 'Mengganti', 'kata kerja', 'sedang'],
  ['Remove', 'Menyingkirkan', 'kata kerja', 'mudah'],
  ['Connect', 'Menghubungkan', 'kata kerja', 'mudah'],
  ['Disconnect', 'Memutuskan sambungan', 'kata kerja', 'sedang'],
  ['Explore', 'Menjelajahi', 'kata kerja', 'mudah'],
  ['Observe', 'Mengamati', 'kata kerja', 'sedang'],
  ['Predict', 'Memprediksi', 'kata kerja', 'sedang'],
  ['Analyze', 'Menganalisis', 'kata kerja', 'sedang'],
  ['Suggest', 'Menyarankan', 'kata kerja', 'sedang'],
  ['Recommend', 'Merekomendasikan', 'kata kerja', 'sedang'],
  ['Warn', 'Memperingatkan', 'kata kerja', 'sedang'],
  ['Whisper', 'Berbisik', 'kata kerja', 'sedang'],
  ['Shout', 'Berteriak', 'kata kerja', 'mudah'],
  ['Laugh', 'Tertawa', 'kata kerja', 'mudah'],
  ['Smile', 'Tersenyum', 'kata kerja', 'mudah'],
  ['Stretch', 'Meregangkan badan', 'kata kerja', 'sedang'],
  ['Breathe', 'Bernapas', 'kata kerja', 'mudah'],
  ['Swallow', 'Menelan', 'kata kerja', 'sulit'],
  ['Chew', 'Mengunyah', 'kata kerja', 'sedang'],
  ['Pour', 'Menuangkan', 'kata kerja', 'sedang'],
  ['Stir', 'Mengaduk', 'kata kerja', 'sedang'],
  ['Boil', 'Merebus hingga mendidih', 'kata kerja', 'mudah'],
  ['Fry', 'Menggoreng', 'kata kerja', 'mudah'],
  ['Bake', 'Memanggang roti', 'kata kerja', 'mudah'],
  ['Slice', 'Mengiris tipis', 'kata kerja', 'sedang'],
  ['Peel', 'Mengupas kulit buah', 'kata kerja', 'sedang'],
  ['Wrap', 'Membungkus', 'kata kerja', 'sedang'],
  ['Fold', 'Melipat', 'kata kerja', 'sedang'],
  ['Lift', 'Mengangkat', 'kata kerja', 'mudah'],
  ['Carry', 'Membawa', 'kata kerja', 'mudah'],
  ['Drop', 'Menjatuhkan', 'kata kerja', 'mudah'],
  ['Throw', 'Melempar', 'kata kerja', 'mudah'],
  ['Catch', 'Menangkap', 'kata kerja', 'mudah'],
  ['Climb', 'Memanjat', 'kata kerja', 'mudah'],
  ['Crawl', 'Merangkak', 'kata kerja', 'sedang'],
  ['Dive', 'Menyelam', 'kata kerja', 'sedang'],
  ['Float', 'Mengapung', 'kata kerja', 'sedang'],
  ['Sink', 'Tenggelam', 'kata kerja', 'sedang'],
  ['Freeze', 'Membeku', 'kata kerja', 'mudah'],
  ['Melt', 'Mencair', 'kata kerja', 'mudah'],
  ['Shine', 'Bersinar', 'kata kerja', 'mudah'],
  ['Fade', 'Memudar', 'kata kerja', 'sulit'],
  ['Grow', 'Tumbuh', 'kata kerja', 'mudah'],
  ['Bloom', 'Mekar', 'kata kerja', 'sedang'],
  ['Survive', 'Bertahan hidup', 'kata kerja', 'sedang'],
  ['Escape', 'Melarikan diri', 'kata kerja', 'sedang'],
  ['Chase', 'Mengejar', 'kata kerja', 'sedang'],
  ['Hide', 'Bersembunyi', 'kata kerja', 'mudah'],
  ['Search', 'Mencari', 'kata kerja', 'mudah'],
  ['Solve', 'Memecahkan masalah', 'kata kerja', 'mudah'],
  ['Negotiate', 'Bernegosiasi', 'kata kerja', 'sulit'],
  ['Persuade', 'Membujuk', 'kata kerja', 'sulit'],
  ['Interrupt', 'Menyela pembicaraan', 'kata kerja', 'sulit'],
  ['Hesitate', 'Ragu-ragu', 'kata kerja', 'sulit'],
  ['Appreciate', 'Menghargai', 'kata kerja', 'sedang'],
  ['Contribute', 'Berkontribusi', 'kata kerja', 'sulit'],
  ['Maintain', 'Memelihara atau menjaga', 'kata kerja', 'sedang'],
  ['Expand', 'Memperluas', 'kata kerja', 'sulit'],
  ['Reduce', 'Mengurangi', 'kata kerja', 'sedang'],
  ['Increase', 'Meningkatkan', 'kata kerja', 'mudah'],
  ['Combine', 'Menggabungkan', 'kata kerja', 'sedang'],
  ['Separate', 'Memisahkan', 'kata kerja', 'sedang'],
  ['Translate', 'Menerjemahkan', 'kata kerja', 'mudah'],
  ['Pronounce', 'Mengucapkan kata', 'kata kerja', 'sedang'],
  ['Memorize', 'Menghafal', 'kata kerja', 'sedang'],
  ['Practice', 'Berlatih', 'kata kerja', 'mudah'],
  ['Compete', 'Berkompetisi', 'kata kerja', 'sedang'],
  ['Participate', 'Berpartisipasi', 'kata kerja', 'sulit'],
  ['Volunteer', 'Menjadi sukarelawan', 'kata kerja', 'sulit'],
  ['Adopt', 'Mengadopsi', 'kata kerja', 'sedang'],
  ['Donate', 'Menyumbangkan', 'kata kerja', 'sedang'],
  ['Recycle', 'Mendaur ulang', 'kata kerja', 'sedang'],
  ['Invest', 'Berinvestasi', 'kata kerja', 'sedang'],
  ['Calculate', 'Menghitung', 'kata kerja', 'sedang'],
  ['Confirm', 'Mengonfirmasi', 'kata kerja', 'sedang'],
  ['Approve', 'Menyetujui', 'kata kerja', 'sedang'],
  ['Reject', 'Menolak pengajuan', 'kata kerja', 'sedang'],
  ['Register', 'Mendaftar', 'kata kerja', 'mudah'],
  ['Subscribe', 'Berlangganan', 'kata kerja', 'mudah'],
  ['Publish', 'Menerbitkan', 'kata kerja', 'sedang'],
  ['Broadcast', 'Menyiarkan', 'kata kerja', 'sedang'],
  ['Manage', 'Mengelola', 'kata kerja', 'mudah'],
  ['Evaluate', 'Mengevaluasi', 'kata kerja', 'sulit'],
  ['Guarantee', 'Menjamin', 'kata kerja', 'sulit'],
  ['Estimate', 'Memperkirakan', 'kata kerja', 'sulit'],
  ['Wander', 'Berkelana tanpa tujuan', 'kata kerja', 'sulit'],
  ['Admire', 'Mengagumi', 'kata kerja', 'sedang'],
  ['Suspect', 'Mencurigai', 'kata kerja', 'sulit'],
  ['Confess', 'Mengakui kesalahan', 'kata kerja', 'sulit'],
  ['Witness', 'Menyaksikan langsung', 'kata kerja', 'sulit'],
  ['Rescue', 'Menyelamatkan', 'kata kerja', 'sedang'],
  ['Repair', 'Membetulkan', 'kata kerja', 'mudah'],

  // Adjectives
  ['Curious', 'Penasaran', 'kata sifat', 'mudah'],
  ['Brave', 'Berani', 'kata sifat', 'mudah'],
  ['Shy', 'Pemalu', 'kata sifat', 'mudah'],
  ['Polite', 'Sopan', 'kata sifat', 'mudah'],
  ['Rude', 'Kasar tidak sopan', 'kata sifat', 'mudah'],
  ['Honest', 'Jujur', 'kata sifat', 'mudah'],
  ['Greedy', 'Serakah', 'kata sifat', 'sedang'],
  ['Generous', 'Dermawan', 'kata sifat', 'sedang'],
  ['Stubborn', 'Keras kepala', 'kata sifat', 'sulit'],
  ['Humble', 'Rendah hati', 'kata sifat', 'sedang'],
  ['Proud', 'Bangga', 'kata sifat', 'mudah'],
  ['Anxious', 'Cemas', 'kata sifat', 'sulit'],
  ['Calm', 'Tenang', 'kata sifat', 'mudah'],
  ['Furious', 'Sangat marah', 'kata sifat', 'sulit'],
  ['Cheerful', 'Ceria', 'kata sifat', 'mudah'],
  ['Lonely', 'Kesepian', 'kata sifat', 'mudah'],
  ['Jealous', 'Cemburu atau iri', 'kata sifat', 'sedang'],
  ['Grateful', 'Bersyukur', 'kata sifat', 'sedang'],
  ['Exhausted', 'Sangat kelelahan', 'kata sifat', 'sedang'],
  ['Ancient', 'Sangat kuno', 'kata sifat', 'sedang'],
  ['Modern', 'Modern masa kini', 'kata sifat', 'mudah'],
  ['Fragile', 'Mudah pecah', 'kata sifat', 'sulit'],
  ['Sturdy', 'Kokoh kuat', 'kata sifat', 'sulit'],
  ['Smooth', 'Halus', 'kata sifat', 'mudah'],
  ['Rough', 'Kasar permukaannya', 'kata sifat', 'sedang'],
  ['Narrow', 'Sempit', 'kata sifat', 'sedang'],
  ['Wide', 'Lebar', 'kata sifat', 'mudah'],
  ['Shallow', 'Dangkal', 'kata sifat', 'sulit'],
  ['Deep', 'Dalam', 'kata sifat', 'mudah'],
  ['Crowded', 'Padat ramai', 'kata sifat', 'sedang'],
  ['Empty', 'Kosong', 'kata sifat', 'mudah'],
  ['Bright', 'Terang', 'kata sifat', 'mudah'],
  ['Dim', 'Redup', 'kata sifat', 'sedang'],
  ['Silent', 'Sunyi', 'kata sifat', 'mudah'],
  ['Noisy', 'Berisik', 'kata sifat', 'mudah'],
  ['Delicious', 'Lezat', 'kata sifat', 'mudah'],
  ['Bitter', 'Pahit', 'kata sifat', 'mudah'],
  ['Sour', 'Asam', 'kata sifat', 'mudah'],
  ['Salty', 'Asin', 'kata sifat', 'mudah'],
  ['Spicy', 'Pedas', 'kata sifat', 'mudah'],
  ['Crispy', 'Renyah', 'kata sifat', 'mudah'],
  ['Raw', 'Mentah', 'kata sifat', 'sedang'],
  ['Ripe', 'Matang siap dimakan', 'kata sifat', 'sedang'],
  ['Rotten', 'Busuk', 'kata sifat', 'sedang'],
  ['Expensive', 'Mahal', 'kata sifat', 'mudah'],
  ['Affordable', 'Terjangkau harganya', 'kata sifat', 'sedang'],
  ['Valuable', 'Berharga', 'kata sifat', 'sedang'],
  ['Ordinary', 'Biasa saja', 'kata sifat', 'sedang'],
  ['Unique', 'Unik tiada duanya', 'kata sifat', 'mudah'],
  ['Rare', 'Langka', 'kata sifat', 'sedang'],
  ['Common', 'Umum lazim', 'kata sifat', 'mudah'],
  ['Urgent', 'Mendesak', 'kata sifat', 'sedang'],
  ['Permanent', 'Permanen tetap', 'kata sifat', 'sedang'],
  ['Temporary', 'Sementara', 'kata sifat', 'sedang'],
  ['Flexible', 'Lentur fleksibel', 'kata sifat', 'mudah'],
  ['Accurate', 'Akurat tepat', 'kata sifat', 'sedang'],
  ['Reliable', 'Dapat diandalkan', 'kata sifat', 'sulit'],
  ['Brilliant', 'Cemerlang', 'kata sifat', 'sedang'],
  ['Clumsy', 'Ceroboh kikuk', 'kata sifat', 'sulit'],
  ['Awkward', 'Canggung', 'kata sifat', 'sedang'],
  ['Convenient', 'Nyaman praktis', 'kata sifat', 'sulit'],
  ['Invisible', 'Tak terlihat', 'kata sifat', 'sedang'],
  ['Independent', 'Mandiri', 'kata sifat', 'sedang'],
  ['Confident', 'Percaya diri', 'kata sifat', 'mudah'],
  ['Ambitious', 'Ambisius', 'kata sifat', 'sedang'],
  ['Bilingual', 'Menguasai dua bahasa', 'kata sifat', 'sulit'],
  ['Fluent', 'Fasih lancar', 'kata sifat', 'sedang'],
  ['Harmful', 'Berbahaya merugikan', 'kata sifat', 'sedang'],
  ['Harmless', 'Tidak berbahaya', 'kata sifat', 'sedang'],
  ['Peaceful', 'Damai', 'kata sifat', 'mudah'],
  ['Mysterious', 'Misterius', 'kata sifat', 'mudah'],
  ['Enormous', 'Sangat besar', 'kata sifat', 'sedang'],
  ['Tiny', 'Sangat kecil', 'kata sifat', 'mudah'],
  ['Swift', 'Cepat gesit', 'kata sifat', 'sulit'],
  ['Slippery', 'Licin', 'kata sifat', 'sedang'],
  ['Sticky', 'Lengket', 'kata sifat', 'sedang'],
  ['Dusty', 'Berdebu', 'kata sifat', 'mudah'],
  ['Foggy', 'Berkabut', 'kata sifat', 'sedang'],
  ['Humid', 'Lembap gerah', 'kata sifat', 'sulit'],
  ['Chilly', 'Agak dingin', 'kata sifat', 'sedang'],
  ['Freezing', 'Sangat membekukan', 'kata sifat', 'mudah'],
  ['Boiling', 'Sangat panas mendidih', 'kata sifat', 'mudah'],
  ['Blunt', 'Tumpul', 'kata sifat', 'sulit'],
  ['Sharp', 'Tajam', 'kata sifat', 'mudah'],
  ['Hollow', 'Berongga kosong dalam', 'kata sifat', 'sulit'],
  ['Solid', 'Padat kokoh', 'kata sifat', 'mudah'],
  ['Transparent', 'Transparan bening', 'kata sifat', 'sedang'],
  ['Opaque', 'Buram tak tembus pandang', 'kata sifat', 'sulit'],
  ['Genuine', 'Asli murni', 'kata sifat', 'sulit'],
  ['Artificial', 'Buatan sintetis', 'kata sifat', 'sulit'],
  ['Famous', 'Terkenal', 'kata sifat', 'mudah'],
  ['Anonymous', 'Anonim tanpa nama', 'kata sifat', 'sulit'],
  ['Available', 'Tersedia', 'kata sifat', 'mudah'],
  ['Optional', 'Opsional tidak wajib', 'kata sifat', 'sedang'],
  ['Mandatory', 'Wajib dilaksanakan', 'kata sifat', 'sulit'],
  ['Similar', 'Serupa mirip', 'kata sifat', 'mudah'],
  ['Opposite', 'Berlawanan', 'kata sifat', 'mudah'],
  ['Essential', 'Sangat penting utama', 'kata sifat', 'sulit'],
  ['Frequent', 'Sering terjadi', 'kata sifat', 'sedang'],
  ['Sufficient', 'Cukup memadai', 'kata sifat', 'sulit'],

  // Adverbs
  ['Always', 'Selalu', 'kata keterangan', 'mudah'],
  ['Never', 'Tidak pernah', 'kata keterangan', 'mudah'],
  ['Usually', 'Biasanya', 'kata keterangan', 'mudah'],
  ['Rarely', 'Jarang', 'kata keterangan', 'sedang'],
  ['Seldom', 'Sangat jarang', 'kata keterangan', 'sulit'],
  ['Suddenly', 'Tiba-tiba', 'kata keterangan', 'mudah'],
  ['Gradually', 'Secara bertahap', 'kata keterangan', 'sulit'],
  ['Quickly', 'Dengan cepat', 'kata keterangan', 'mudah'],
  ['Slowly', 'Dengan pelan', 'kata keterangan', 'mudah'],
  ['Carefully', 'Dengan hati-hati', 'kata keterangan', 'mudah'],
  ['Quietly', 'Dengan tenang pelan', 'kata keterangan', 'mudah'],
  ['Loudly', 'Dengan keras', 'kata keterangan', 'mudah'],
  ['Immediately', 'Segera langsung', 'kata keterangan', 'sedang'],
  ['Eventually', 'Pada akhirnya', 'kata keterangan', 'sulit'],
  ['Fortunately', 'Untungnya', 'kata keterangan', 'sedang'],
  ['Unfortunately', 'Sayangnya', 'kata keterangan', 'sedang'],
  ['Honestly', 'Sejujurnya', 'kata keterangan', 'mudah'],
  ['Definitely', 'Pastinya', 'kata keterangan', 'sedang'],
  ['Probably', 'Kemungkinan besar', 'kata keterangan', 'sedang'],
  ['Perhaps', 'Barangkali', 'kata keterangan', 'sedang'],
  ['Hardly', 'Hampir tidak', 'kata keterangan', 'sulit'],
  ['Nearly', 'Hampir', 'kata keterangan', 'sedang'],
  ['Already', 'Sudah', 'kata keterangan', 'mudah'],
  ['Outside', 'Di luar', 'kata keterangan', 'mudah'],
  ['Inside', 'Di dalam', 'kata keterangan', 'mudah'],
  ['Nearby', 'Di dekat sini', 'kata keterangan', 'sedang'],
  ['Abroad', 'Di luar negeri', 'kata keterangan', 'sedang'],
  ['Upstairs', 'Di lantai atas', 'kata keterangan', 'mudah'],
  ['Downstairs', 'Di lantai bawah', 'kata keterangan', 'mudah'],
  ['Meanwhile', 'Sementara itu', 'kata keterangan', 'sulit'],
  ['Therefore', 'Oleh karena itu', 'kata keterangan', 'sulit'],
  ['However', 'Namun demikian', 'kata keterangan', 'sedang'],
  ['Moreover', 'Selain itu juga', 'kata keterangan', 'sulit'],
  ['Otherwise', 'Jika tidak', 'kata keterangan', 'sulit'],
  ['Elsewhere', 'Di tempat lain', 'kata keterangan', 'sulit'],
  ['Together', 'Bersama-sama', 'kata keterangan', 'mudah'],
  ['Directly', 'Secara langsung', 'kata keterangan', 'sedang'],
  ['Completely', 'Sepenuhnya', 'kata keterangan', 'sedang'],
  ['Slightly', 'Sedikit', 'kata keterangan', 'sedang'],
  ['Constantly', 'Terus-menerus', 'kata keterangan', 'sulit'],
  ['Frequently', 'Kerap kali', 'kata keterangan', 'sedang'],
  ['Briefly', 'Secara singkat', 'kata keterangan', 'sulit'],
  ['Accidently', 'Secara tidak sengaja', 'kata keterangan', 'sedang'],
  ['Actually', 'Sebenarnya', 'kata keterangan', 'mudah'],
  ['Recently', 'Baru-baru ini', 'kata keterangan', 'sedang'],
  ['Especially', 'Terutama', 'kata keterangan', 'sedang'],
  ['Generally', 'Secara umum', 'kata keterangan', 'sedang'],
  ['Properly', 'Dengan benar', 'kata keterangan', 'sedang'],
  ['Clearly', 'Dengan jelas', 'kata keterangan', 'mudah'],
  ['Deeply', 'Secara mendalam', 'kata keterangan', 'sedang'],
];

const IRREGULAR_VERBS: Array<[v1: string, v2: string, v3: string, id: string]> = [
  ['go', 'went', 'gone', 'pergi'],
  ['eat', 'ate', 'eaten', 'makan'],
  ['drink', 'drank', 'drunk', 'minum'],
  ['write', 'wrote', 'written', 'menulis'],
  ['speak', 'spoke', 'spoken', 'berbicara'],
  ['break', 'broke', 'broken', 'memecahkan'],
  ['choose', 'chose', 'chosen', 'memilih'],
  ['drive', 'drove', 'driven', 'mengemudi'],
  ['forget', 'forgot', 'forgotten', 'melupakan'],
  ['forgive', 'forgave', 'forgiven', 'memaafkan'],
  ['freeze', 'froze', 'frozen', 'membeku'],
  ['give', 'gave', 'given', 'memberi'],
  ['hide', 'hid', 'hidden', 'bersembunyi'],
  ['know', 'knew', 'known', 'mengetahui'],
  ['ride', 'rode', 'ridden', 'mengendarai'],
  ['rise', 'rose', 'risen', 'terbit atau naik'],
  ['see', 'saw', 'seen', 'melihat'],
  ['shake', 'shook', 'shaken', 'menggoyangkan'],
  ['show', 'showed', 'shown', 'menunjukkan'],
  ['sing', 'sang', 'sung', 'bernyanyi'],
  ['sink', 'sank', 'sunk', 'tenggelam'],
  ['steal', 'stole', 'stolen', 'mencuri'],
  ['swim', 'swam', 'swum', 'berenang'],
  ['take', 'took', 'taken', 'mengambil'],
  ['throw', 'threw', 'thrown', 'melempar'],
  ['wake', 'woke', 'woken', 'bangun tidur'],
  ['wear', 'wore', 'worn', 'memakai'],
  ['begin', 'began', 'begun', 'memulai'],
  ['bite', 'bit', 'bitten', 'menggigit'],
  ['blow', 'blew', 'blown', 'meniup'],
  ['draw', 'drew', 'drawn', 'menggambar'],
  ['fall', 'fell', 'fallen', 'jatuh'],
  ['fly', 'flew', 'flown', 'terbang'],
  ['grow', 'grew', 'grown', 'tumbuh'],
  ['ring', 'rang', 'rung', 'berdering'],
  ['shrink', 'shrank', 'shrunk', 'menyusut'],
  ['spring', 'sprang', 'sprung', 'melompat'],
  ['swear', 'swore', 'sworn', 'bersumpah'],
  ['tear', 'tore', 'torn', 'merobek'],
  ['buy', 'bought', 'bought', 'membeli'],
  ['bring', 'brought', 'brought', 'membawa'],
  ['catch', 'caught', 'caught', 'menangkap'],
  ['fight', 'fought', 'fought', 'bertarung'],
  ['teach', 'taught', 'taught', 'mengajar'],
  ['think', 'thought', 'thought', 'berpikir'],
  ['seek', 'sought', 'sought', 'mencari'],
  ['build', 'built', 'built', 'membangun'],
  ['feel', 'felt', 'felt', 'merasakan'],
  ['find', 'found', 'found', 'menemukan'],
  ['hear', 'heard', 'heard', 'mendengar'],
  ['hold', 'held', 'held', 'memegang'],
  ['keep', 'kept', 'kept', 'menyimpan'],
  ['lead', 'led', 'led', 'memimpin'],
  ['leave', 'left', 'left', 'meninggalkan'],
  ['lend', 'lent', 'lent', 'meminjamkan'],
  ['lose', 'lost', 'lost', 'kehilangan'],
  ['make', 'made', 'made', 'membuat'],
  ['mean', 'meant', 'meant', 'berarti'],
  ['meet', 'met', 'met', 'bertemu'],
  ['pay', 'paid', 'paid', 'membayar'],
  ['say', 'said', 'said', 'mengatakan'],
  ['sell', 'sold', 'sold', 'menjual'],
  ['send', 'sent', 'sent', 'mengirim'],
  ['shine', 'shone', 'shone', 'bersinar'],
  ['shoot', 'shot', 'shot', 'menembak'],
  ['sit', 'sat', 'sat', 'duduk'],
  ['sleep', 'slept', 'slept', 'tidur'],
  ['spend', 'spent', 'spent', 'menghabiskan'],
  ['stand', 'stood', 'stood', 'berdiri'],
  ['stick', 'stuck', 'stuck', 'menempel'],
  ['sweep', 'swept', 'swept', 'menyapu'],
  ['tell', 'told', 'told', 'menceritakan'],
  ['understand', 'understood', 'understood', 'memahami'],
  ['win', 'won', 'won', 'menang'],
  ['become', 'became', 'become', 'menjadi'],
  ['come', 'came', 'come', 'datang'],
  ['run', 'ran', 'run', 'berlari'],
  ['dig', 'dug', 'dug', 'menggali'],
  ['hang', 'hung', 'hung', 'menggantung'],
  ['slide', 'slid', 'slid', 'meluncur'],
  ['sting', 'stung', 'stung', 'menyengat'],
  ['swing', 'swung', 'swung', 'mengayun'],
  ['bleed', 'bled', 'bled', 'berdarah'],
  ['feed', 'fed', 'fed', 'memberi makan'],
  ['bend', 'bent', 'bent', 'membengkokkan'],
  ['burn', 'burnt', 'burnt', 'membakar'],
  ['dream', 'dreamt', 'dreamt', 'bermimpi'],
  ['kneel', 'knelt', 'knelt', 'berlutut'],
  ['leap', 'leapt', 'leapt', 'meloncat'],
  ['light', 'lit', 'lit', 'menyalakan'],
  ['strike', 'struck', 'struck', 'memukul'],
  ['weave', 'wove', 'woven', 'menenun'],
  ['forbid', 'forbade', 'forbidden', 'melarang'],
  ['overcome', 'overcame', 'overcome', 'mengatasi'],
  ['withdraw', 'withdrew', 'withdrawn', 'menarik kembali'],
  ['broadcast', 'broadcast', 'broadcast', 'menyiarkan'],
  ['spread', 'spread', 'spread', 'menyebarkan'],
  ['burst', 'burst', 'burst', 'meledak pecah'],
  ['split', 'split', 'split', 'membelah'],
  ['upset', 'upset', 'upset', 'membuat kesal'],
];

const SYNONYMS: Array<[string, string, string[]]> = [
  ['Happy', 'Joyful', ['Angry', 'Tired', 'Empty']],
  ['Big', 'Enormous', ['Tiny', 'Short', 'Slow']],
  ['Small', 'Tiny', ['Huge', 'Loud', 'Heavy']],
  ['Fast', 'Rapid', ['Lazy', 'Late', 'Weak']],
  ['Slow', 'Sluggish', ['Quick', 'Bright', 'Sharp']],
  ['Smart', 'Intelligent', ['Foolish', 'Sleepy', 'Rude']],
  ['Brave', 'Courageous', ['Cowardly', 'Shy', 'Fragile']],
  ['Beautiful', 'Gorgeous', ['Ugly', 'Plain', 'Noisy']],
  ['Angry', 'Furious', ['Calm', 'Cheerful', 'Polite']],
  ['Sad', 'Sorrowful', ['Excited', 'Proud', 'Lucky']],
  ['Begin', 'Start', ['Finish', 'Pause', 'Break']],
  ['Finish', 'Complete', ['Open', 'Delay', 'Forget']],
  ['Help', 'Assist', ['Ignore', 'Punish', 'Block']],
  ['Buy', 'Purchase', ['Sell', 'Borrow', 'Hide']],
  ['Answer', 'Reply', ['Question', 'Forget', 'Cancel']],
  ['Rich', 'Wealthy', ['Poor', 'Hungry', 'Empty']],
  ['Cheap', 'Inexpensive', ['Costly', 'Rare', 'Ancient']],
  ['Easy', 'Simple', ['Complex', 'Harsh', 'Heavy']],
  ['Hard', 'Difficult', ['Gentle', 'Smooth', 'Light']],
  ['Clean', 'Spotless', ['Messy', 'Dusty', 'Muddy']],
  ['Quiet', 'Silent', ['Loud', 'Noisy', 'Busy']],
  ['Old', 'Ancient', ['Brand-new', 'Fresh', 'Young']],
  ['Safe', 'Secure', ['Risky', 'Wild', 'Broken']],
  ['Famous', 'Renowned', ['Unknown', 'Hidden', 'Ordinary']],
  ['Kind', 'Generous', ['Cruel', 'Selfish', 'Greedy']],
  ['Repair', 'Fix', ['Destroy', 'Damage', 'Drop']],
  ['Correct', 'Accurate', ['Wrong', 'False', 'Vague']],
  ['Wrong', 'Incorrect', ['True', 'Exact', 'Fair']],
  ['Strong', 'Powerful', ['Feeble', 'Soft', 'Brittle']],
  ['Weak', 'Fragile', ['Mighty', 'Solid', 'Tough']],
  ['Tired', 'Exhausted', ['Energetic', 'Fresh', 'Awake']],
  ['Curious', 'Inquisitive', ['Bored', 'Indifferent', 'Sleepy']],
  ['Polite', 'Courteous', ['Rude', 'Harsh', 'Proud']],
  ['Funny', 'Hilarious', ['Boring', 'Serious', 'Gloomy']],
  ['Cold', 'Chilly', ['Boiling', 'Warm', 'Spicy']],
  ['Hot', 'Scorching', ['Freezing', 'Cool', 'Icy']],
  ['Strange', 'Peculiar', ['Normal', 'Common', 'Familiar']],
  ['Lucky', 'Fortunate', ['Unlucky', 'Tragic', 'Bleak']],
  ['Scared', 'Terrified', ['Fearless', 'Bold', 'Relaxed']],
  ['Huge', 'Massive', ['Miniature', 'Narrow', 'Shallow']],
  ['Gift', 'Present', ['Fine', 'Bill', 'Debt']],
  ['Job', 'Occupation', ['Hobby', 'Holiday', 'Break']],
  ['Trip', 'Journey', ['Stay', 'Rest', 'Stop']],
  ['Rule', 'Regulation', ['Chaos', 'Rumor', 'Joke']],
  ['Error', 'Mistake', ['Success', 'Proof', 'Fact']],
  ['Center', 'Middle', ['Corner', 'Edge', 'Border']],
  ['Bright', 'Radiant', ['Dark', 'Gloomy', 'Dim']],
  ['Wet', 'Damp', ['Dry', 'Arid', 'Crisp']],
  ['Thin', 'Slender', ['Thick', 'Bulky', 'Broad']],
  ['Loyal', 'Faithful', ['Disloyal', 'Fickle', 'Hostile']],
];

const ANTONYMS: Array<[string, string, string[]]> = [
  ['Early', 'Late', ['Soon', 'Fast', 'Quick']],
  ['Win', 'Lose', ['Play', 'Score', 'Beat']],
  ['Accept', 'Reject', ['Agree', 'Take', 'Receive']],
  ['Borrow', 'Lend', ['Keep', 'Save', 'Buy']],
  ['Expand', 'Shrink', ['Grow', 'Stretch', 'Widen']],
  ['Increase', 'Decrease', ['Raise', 'Add', 'Boost']],
  ['Remember', 'Forget', ['Recall', 'Keep', 'Notice']],
  ['Create', 'Destroy', ['Build', 'Design', 'Make']],
  ['Brave', 'Cowardly', ['Bold', 'Strong', 'Fierce']],
  ['Polite', 'Rude', ['Kind', 'Warm', 'Gentle']],
  ['Deep', 'Shallow', ['Wide', 'High', 'Thick']],
  ['Wide', 'Narrow', ['Broad', 'Long', 'Huge']],
  ['Sharp', 'Blunt', ['Pointy', 'Bright', 'Hard']],
  ['Smooth', 'Rough', ['Soft', 'Flat', 'Neat']],
  ['Transparent', 'Opaque', ['Clear', 'Glassy', 'Thin']],
  ['Permanent', 'Temporary', ['Forever', 'Lasting', 'Steady']],
  ['Mandatory', 'Optional', ['Forced', 'Strict', 'Urgent']],
  ['Ancient', 'Modern', ['Historic', 'Old', 'Aged']],
  ['Generous', 'Selfish', ['Giving', 'Warm', 'Polite']],
  ['Victory', 'Defeat', ['Trophy', 'Glory', 'Prize']],
  ['Success', 'Failure', ['Progress', 'Talent', 'Effort']],
  ['Arrival', 'Departure', ['Landing', 'Visit', 'Entry']],
  ['Public', 'Private', ['Open', 'Shared', 'Global']],
  ['Major', 'Minor', ['Main', 'Grand', 'Huge']],
  ['Liquid', 'Solid', ['Fluid', 'Watery', 'Wet']],
  ['Freeze', 'Melt', ['Chill', 'Cool', 'Ice']],
  ['Float', 'Sink', ['Drift', 'Swim', 'Sail']],
  ['Push', 'Pull', ['Shove', 'Press', 'Throw']],
  ['Love', 'Hate', ['Care', 'Like', 'Adore']],
  ['Truth', 'Lie', ['Fact', 'Proof', 'Clue']],
  ['Full', 'Empty', ['Packed', 'Heavy', 'Loaded']],
  ['Tight', 'Loose', ['Firm', 'Close', 'Snug']],
  ['Noisy', 'Quiet', ['Loud', 'Rowdy', 'Busy']],
  ['Honest', 'Dishonest', ['True', 'Fair', 'Just']],
  ['Heavy', 'Light', ['Dense', 'Thick', 'Solid']],
  ['Sweet', 'Bitter', ['Sugary', 'Tasty', 'Yummy']],
  ['Bright', 'Dark', ['Sunny', 'Clear', 'Shiny']],
  ['Innocent', 'Guilty', ['Pure', 'Clean', 'Kind']],
  ['Include', 'Exclude', ['Add', 'Join', 'Merge']],
  ['Simple', 'Complex', ['Easy', 'Plain', 'Clear']],
  ['Rare', 'Common', ['Unique', 'Scarce', 'Odd']],
  ['Active', 'Passive', ['Busy', 'Lively', 'Alert']],
  ['Artificial', 'Natural', ['Fake', 'Plastic', 'Coded']],
  ['Maximum', 'Minimum', ['Peak', 'Top', 'Upper']],
  ['Forward', 'Backward', ['Ahead', 'Front', 'Next']],
  ['Positive', 'Negative', ['Bright', 'Sure', 'Good']],
  ['Wild', 'Tame', ['Fierce', 'Free', 'Raw']],
  ['Vertical', 'Horizontal', ['Upright', 'Tall', 'Steep']],
  ['Optimistic', 'Pessimistic', ['Hopeful', 'Cheerful', 'Bright']],
  ['Stingy', 'Generous', ['Greedy', 'Mean', 'Selfish']],
];

const IDIOMS: Array<[idiom: string, meaning: string, distractors: string[]]> = [
  ['Break a leg', 'Semoga berhasil / sukses (biasanya sebelum tampil)', ['Patah kaki beneran', 'Berlari sangat cepat', 'Menyerah sebelum mulai']],
  ['Piece of cake', 'Sesuatu yang sangat mudah dilakukan', ['Makanan manis favorit', 'Bagian kecil rahasia', 'Hadiah ulang tahun']],
  ['Once in a blue moon', 'Sangat jarang sekali terjadi', ['Setiap malam purnama', 'Saat hujan turun deras', 'Tepat tengah malam']],
  ['Hit the sack', 'Pergi tidur', ['Memukul karung tinju', 'Pergi berbelanja', 'Keluar rumah buru-buru']],
  ['Under the weather', 'Sedang kurang enak badan / sakit ringan', ['Berjalan di tengah hujan', 'Menonton prakiraan cuaca', 'Kepanasan di luar']],
  ['Spill the beans', 'Membocorkan rahasia', ['Menjatuhkan makanan di dapur', 'Memasak sup kacang', 'Berbohong terus-menerus']],
  ['Cost an arm and a leg', 'Harganya sangat mahal sekali', ['Sangat murah meriah', 'Dijual di apotek', 'Gratis tanpa bayar']],
  ['Call it a day', 'Mengakhiri pekerjaan untuk hari ini', ['Menelepon teman siang hari', 'Memulai proyek baru', 'Lembur sampai pagi']],
  ['Bite the bullet', 'Memberanikan diri menghadapi situasi sulit', ['Berhati-hati saat makan', 'Menghindari masalah', 'Marah besar']],
  ['Cut corners', 'Mengerjakan sesuatu asal-asalan demi hemat waktu/biaya', ['Menggambar segi empat', 'Menyetir terlalu cepat', 'Berbelanja di sudut kota']],
  ['Let the cat out of the bag', 'Tidak sengaja membuka rahasia', ['Memelihara kucing lucu', 'Kehilangan tas belanja', 'Pulang terlambat']],
  ['Speak of the devil', 'Baru saja dibicarakan, orangnya muncul', ['Membicarakan hal seram', 'Menyimpan dendam lama', 'Melanggar aturan']],
  ['A blessing in disguise', 'Hal baik yang awalnya tampak buruk', ['Kostum pesta terbaik', 'Hadiah yang disembunyikan', 'Doa di pagi hari']],
  ['Burn the midnight oil', 'Begadang bekerja atau belajar sampai larut malam', ['Mematikan lampu tepat waktu', 'Memasak saat sahur', 'Bangun sangat pagi']],
  ['On cloud nine', 'Merasa sangat bahagia sekali', ['Takut ketinggian', 'Bepergian naik pesawat', 'Sedang bingung berat']],
  ['See eye to eye', 'Sependapat atau setuju sepenuhnya', ['Saling menatap tajam', 'Beradu argumen', 'Berbeda pilihan']],
  ['Miss the boat', 'Melewatkan kesempatan emas', ['Ketinggalan jadwal kapal saja', 'Berlibur ke pulau', 'Berenang terlalu jauh']],
  ['Hang in there', 'Tetap semangat dan jangan menyerah', ['Menggantung baju di jemuran', 'Menunggu di depan pintu', 'Berhenti di tengah jalan']],
  ['Wrap your head around', 'Memahami sesuatu yang rumit', ['Memakai topi hangat', 'Menggelengkan kepala', 'Melupakan kejadian lama']],
  ['Actions speak louder than words', 'Perbuatan lebih bermakna daripada sekadar omongan', ['Berbicara dengan suara keras', 'Menulis surat panjang', 'Berjanji berulang kali']],
  ['Kill two birds with one stone', 'Menyelesaikan dua tujuan sekaligus dalam satu usaha', ['Membuang batu sembarangan', 'Merawat burung peliharaan', 'Mengerjakan hal sia-sia']],
  ['Every cloud has a silver lining', 'Selalu ada hikmah di balik setiap kesulitan', ['Cuaca mendung selalu hujan', 'Awan berwarna perak saat siang', 'Jangan pernah keluar rumah']],
  ['Hold your horses', 'Tahan dulu, sabar, jangan terburu-buru', ['Pergi berkuda di desa', 'Berlari lebih kencang', 'Menyerahkan kendali']],
  ['No pain, no gain', 'Tidak ada hasil tanpa usaha dan perjuangan', ['Semua hasil datang instan', 'Hindari olahraga berat', 'Jangan bekerja keras']],
  ['Break the ice', 'Mencairkan suasana yang kaku atau canggung', ['Memecahkan es batu di gelas', 'Mengakhiri pertemanan', 'Membeku karena dingin']],
  ['In hot water', 'Sedang dalam masalah besar', ['Mandi air hangat', 'Menikmati teh panas', 'Berlibur di pemandian air panas']],
  ['Better late than never', 'Lebih baik terlambat daripada tidak sama sekali', ['Datang terlambat selalu benar', 'Jangan pernah datang', 'Harus selalu tepat waktu']],
  ['Cold feet', 'Mendadak takut atau ragu melakukan sesuatu yang sudah direncanakan', ['Kaki kedinginan tanpa kaus kaki', 'Lari marathon', 'Sangat percaya diri']],
  ['Time flies', 'Waktu terasa berlalu sangat cepat', ['Jam dinding rusak', 'Pesawat terlambat terbang', 'Hari terasa sangat lama']],
  ['Back to the drawing board', 'Mengulang perencanaan dari awal karena gagal', ['Pergi membeli pensil', 'Pameran lukisan selesai', 'Sudah berhasil sempurna']],
  ['Hit the nail on the head', 'Tepat sasaran atau benar sekali', ['Memperbaiki atap rumah', 'Melukai jari sendiri', 'Menebak secara acak']],
  ['Get out of hand', 'Menjadi di luar kendali', ['Melepaskan bola basket', 'Pergi berjalan-jalan', 'Sangat rapi dan tertib']],
  ['Pull someone’s leg', 'Bercanda atau menggoda seseorang', ['Menarik celana teman', 'Menolong orang jatuh', 'Berlari bersama']],
  ['On the tip of my tongue', 'Hampir teringat tetapi belum terucap', ['Makanan terasa sangat pedas', 'Lupa cara membaca', 'Berbicara sangat lancar']],
  ['Go the extra mile', 'Berusaha lebih keras dari yang diharapkan', ['Joging setiap sore', 'Tersesat di jalan tol', 'Menyelesaikan dengan asal']],
  ['Keep your chin up', 'Tetap tegar dan optimis menghadapi cobaan', ['Melihat langit terus-menerus', 'Mengangkat beban berat', 'Merasa sombong']],
  ['Think outside the box', 'Berpikir kreatif dan berbeda dari cara biasa', ['Membuka paket belanja', 'Bekerja di dalam ruangan', 'Menghafal tanpa paham']],
  ['Cry over spilled milk', 'Menyesali sesuatu yang sudah terlanjur terjadi', ['Membersihkan lantai dapur', 'Minum susu setiap pagi', 'Menangis saat bahagia']],
  ['A penny for your thoughts', 'Menanyakan apa yang sedang dipikirkan seseorang', ['Meminjam uang receh', 'Membeli buku catatan', 'Menebak harga barang']],
  ['By the book', 'Mengikuti aturan dengan sangat patuh', ['Menulis novel baru', 'Membaca sambil makan', 'Melanggar prosedur']],
];

const PHRASAL_VERBS: Array<[pv: string, meaning: string, distractors: string[]]> = [
  ['Give up', 'Menyerah', ['Memberi hadiah', 'Bangun pagi', 'Berlari cepat']],
  ['Turn on', 'Menyalakan (alat/lampu)', ['Mematikan', 'Memutar balik', 'Mengangkat']],
  ['Turn off', 'Mematikan (alat/lampu)', ['Menyalakan', 'Membuka pintu', 'Memperbesar suara']],
  ['Look for', 'Mencari', ['Merawat', 'Melihat ke atas', 'Menghindari']],
  ['Look after', 'Merawat atau menjaga', ['Mencari', 'Menertawakan', 'Melupakan']],
  ['Wake up', 'Bangun tidur', ['Tidur siang', 'Pergi keluar', 'Duduk diam']],
  ['Find out', 'Menemukan informasi / mengetahui', ['Keluar rumah', 'Menghapus file', 'Menutup buku']],
  ['Carry on', 'Melanjutkan', ['Berhenti total', 'Menyerah', 'Membatalkan']],
  ['Put off', 'Menunda', ['Memakai jaket', 'Meletakkan cepat', 'Menyalakan api']],
  ['Call off', 'Membatalkan acara', ['Menelepon balik', 'Mengundang tamu', 'Mempercepat']],
  ['Run out of', 'Kehabisan stok', ['Lari maraton', 'Menambah banyak', 'Membagikan']],
  ['Break down', 'Mogok / rusak (mesin)', ['Memperbaiki cepat', 'Membangun rumah', 'Melompat tinggi']],
  ['Figure out', 'Memecahkan / memahami solusi', ['Melupakan', 'Mengabaikan', 'Membingungkan']],
  ['Fill in', 'Mengisi (formulir)', ['Menghapus', 'Memotong', 'Menyimpan']],
  ['Get along', 'Akur / rukun', ['Bertengkar', 'Berpisah jauh', 'Menyendiri']],
  ['Grow up', 'Tumbuh dewasa', ['Menjadi kecil', 'Jatuh sakit', 'Pergi tidur']],
  ['Hang out', 'Nongkrong santai bareng teman', ['Menjemur pakaian', 'Menutup telepon', 'Bekerja keras']],
  ['Make up', 'Berdamai atau mengarang cerita', ['Membongkar', 'Menghancurkan', 'Menyuruh']],
  ['Pick up', 'Menjemput atau mengambil', ['Menjatuhkan', 'Mengantar pulang', 'Membuang']],
  ['Show up', 'Muncul atau hadir', ['Menghilang', 'Pulang cepat', 'Bersembunyi']],
  ['Slow down', 'Melambatkan kecepatan', ['Mempercepat', 'Melompat', 'Berputar']],
  ['Take off', 'Lepas landas (pesawat) / melepas baju', ['Mendarat', 'Memakai sepatu', 'Menutup tas']],
  ['Try on', 'Mencoba pakaian sebelum membeli', ['Membuang baju', 'Mencuci bersih', 'Menyetrika']],
  ['Work out', 'Berolahraga atau menemukan solusi', ['Tidur terus', 'Menghindari tugas', 'Menangis']],
  ['Check in', 'Melapor masuk (hotel/bandara)', ['Pergi meninggalkan', 'Membayar denda', 'Menutup akun']],
  ['Check out', 'Keluar dari hotel / mengecek sesuatu', ['Tidur malam', 'Membuat akun', 'Menghilang']],
  ['Pass out', 'Pingsan', ['Lulus ujian', 'Berbagi kue', 'Berlari kencang']],
  ['Set up', 'Menyiapkan atau mendirikan', ['Membongkar', 'Menolak', 'Merusak']],
  ['Throw away', 'Membuang sampah/barang', ['Menyimpan rapat', 'Membeli baru', 'Menangkap']],
  ['Log in', 'Masuk ke akun', ['Menghapus akun', 'Mematikan layar', 'Mengunduh file']],
];

const SUBJECT_VERB_ITEMS: Array<[sentence: string, correct: string, wrong: string[], note: string, diff: Difficulty]> = [
  ['She ___ to school every morning by bicycle.', 'goes', ['go', 'going', 'gone'], 'Subjek tunggal "She" pada Simple Present Tense memakai akhiran -es: goes.', 'mudah'],
  ['They ___ football in the park every Sunday.', 'play', ['plays', 'playing', 'played to'], 'Subjek jamak "They" memakai kata kerja dasar: play.', 'mudah'],
  ['My brother ___ watching a movie right now.', 'is', ['are', 'am', 'be'], 'Subjek tunggal "My brother" memakai to be "is" untuk Present Continuous.', 'mudah'],
  ['We ___ studying English when the lights went out.', 'were', ['was', 'are', 'is'], 'Subjek jamak "We" pada Past Continuous memakai "were".', 'sedang'],
  ['He ___ never been to Japan before.', 'has', ['have', 'is', 'was'], 'Present Perfect dengan subjek "He" memakai "has" + V3.', 'sedang'],
  ['I ___ already finished my homework.', 'have', ['has', 'am', 'did'], 'Present Perfect dengan subjek "I" memakai "have" + V3.', 'sedang'],
  ['If it rains tomorrow, we ___ stay at home.', 'will', ['would', 'did', 'was'], 'Conditional Type 1 menggunakan will + V1 untuk kemungkinan nyata.', 'sedang'],
  ['If I ___ you, I would apologize right away.', 'were', ['am', 'was be', 'will be'], 'Conditional Type 2 memakai subjunctive "were" untuk semua subjek.', 'sulit'],
  ['The cake was ___ by my mother yesterday.', 'baked', ['bake', 'baking', 'bakes'], 'Kalimat pasif Past Simple membutuhkan was/were + V3 (baked).', 'sedang'],
  ['Neither Rina nor her friends ___ coming tonight.', 'are', ['is', 'was', 'be'], 'Pada neither...nor, kata kerja mengikuti subjek terdekat ("her friends" → are).', 'sulit'],
  ['Each of the students ___ a textbook.', 'has', ['have', 'are having', 'having'], '"Each of..." selalu dianggap tunggal sehingga memakai "has".', 'sulit'],
  ['There ___ three books on the wooden table.', 'are', ['is', 'was', 'be'], 'Karena "three books" jamak, gunakan "are".', 'mudah'],
  ['Listen! Someone ___ knocking at the door.', 'is', ['are', 'am', 'were'], 'Kata ganti "Someone" selalu tunggal → "is".', 'mudah'],
  ['Tomorrow we ___ going to visit Grandma.', 'are', ['is', 'am', 'be'], 'Subjek "We" berpasangan dengan "are" pada bentuk "be going to".', 'mudah'],
  ['She enjoys ___ mystery novels on weekends.', 'reading', ['to read', 'read', 'reads'], 'Kata kerja "enjoy" selalu diikuti gerund (V-ing): reading.', 'sedang'],
  ['He decided ___ abroad next year.', 'to study', ['studying', 'study', 'studied'], 'Kata kerja "decide" diikuti to-infinitive: to study.', 'sedang'],
  ['Yesterday I ___ my wallet at the café.', 'lost', ['lose', 'losing', 'losed'], 'Bentuk lampau (V2) dari lose adalah lost.', 'mudah'],
  ['By next month, she will have ___ her thesis.', 'completed', ['complete', 'completing', 'completes'], 'Future Perfect Tense: will have + V3 (completed).', 'sulit'],
  ['He is much ___ than his younger sister.', 'taller', ['tall', 'tallest', 'more tall'], 'Bentuk komparatif 1 suku kata menambah -er: taller.', 'mudah'],
  ['This is the ___ book I have ever read.', 'most interesting', ['more interesting', 'interestinger', 'interestingest'], 'Superlatif kata panjang memakai "the most + adjective".', 'sedang'],
  ['You haven’t seen my keys, ___?', 'have you', ['haven’t you', 'did you', 'do you'], 'Question tag untuk kalimat negatif memakai bentuk positif yang sama: have you.', 'sulit'],
  ['She sings very well, ___?', 'doesn’t she', ['does she', 'isn’t she', 'won’t she'], 'Kalimat positif Simple Present (She sings) memakai tag negatif "doesn’t she".', 'sedang'],
  ['We arrived ___ the airport two hours early.', 'at', ['on', 'in', 'to'], 'Gunakan preposisi "at" untuk titik lokasi spesifik seperti bandara/stasiun.', 'sedang'],
  ['My birthday is ___ August 17th.', 'on', ['in', 'at', 'by'], 'Tanggal spesifik menggunakan preposisi "on".', 'mudah'],
  ['The meeting starts ___ 9:00 AM sharp.', 'at', ['on', 'in', 'to'], 'Jam spesifik menggunakan preposisi "at".', 'mudah'],
  ['I was born ___ 2008.', 'in', ['on', 'at', 'by'], 'Tahun dan bulan tanpa tanggal menggunakan preposisi "in".', 'mudah'],
  ['He is good ___ playing the guitar.', 'at', ['in', 'on', 'with'], 'Kolokasi yang tepat adalah "good at + V-ing".', 'sedang'],
  ['She is interested ___ learning Japanese.', 'in', ['on', 'at', 'for'], 'Kolokasi yang tepat adalah "interested in + V-ing".', 'sedang'],
  ['The cat jumped ___ the box to hide.', 'into', ['among', 'during', 'since'], '"Into" menunjukkan gerakan masuk ke dalam suatu ruang.', 'sedang'],
  ['They have lived in Bandung ___ 2018.', 'since', ['for', 'from', 'during'], '"Since" dipakai untuk titik awal waktu, sedangkan "for" untuk durasi.', 'sedang'],
  ['I have waited for you ___ two hours.', 'for', ['since', 'ago', 'until'], '"For" dipakai untuk menyatakan durasi waktu (two hours).', 'mudah'],
  ['She speaks English ___ than before.', 'more fluently', ['fluenter', 'most fluently', 'fluent'], 'Komparatif adverbia berakhiran -ly memakai "more + adverb".', 'sedang'],
  ['I saw ___ elephant at the zoo yesterday.', 'an', ['a', 'some', 'many'], 'Gunakan artikel "an" sebelum bunyi vokal ("elephant").', 'mudah'],
  ['He wants to become ___ honest doctor.', 'an', ['a', 'the much', 'two'], 'Huruf "h" pada "honest" tidak dibaca (silent h), jadi bunyi awalnya vokal → "an".', 'sulit'],
  ['She goes to ___ university in Yogyakarta.', 'a', ['an', 'many', 'few'], 'Kata "university" diawali bunyi konsonan /j/ ("yu"), jadi memakai artikel "a".', 'sulit'],
  ['There isn’t ___ sugar left in the jar.', 'much', ['many', 'few', 'several'], '"Sugar" adalah kata benda tak terhitung (uncountable), gunakan "much".', 'sedang'],
  ['How ___ apples did you buy at the market?', 'many', ['much', 'little', 'less'], '"Apples" bisa dihitung jamak (countable), gunakan "many".', 'mudah'],
  ['___ you mind opening the window, please?', 'Would', ['Are', 'Have', 'Does'], 'Ungkapan sopan baku adalah "Would you mind + V-ing?".', 'sedang'],
  ['He apologized ___ being late to the meeting.', 'for', ['to', 'on', 'about for'], 'Kolokasi baku adalah "apologize for + V-ing".', 'sedang'],
  ['This song reminds me ___ my childhood.', 'of', ['on', 'at', 'with'], 'Kolokasi baku adalah "remind someone of something".', 'sedang'],
];

const CONTEXT_FILL_WORDS: Array<[template: string, answer: string, distractors: string[], idMeaning: string]> = [
  ['Please fasten your ___ before the plane takes off.', 'seatbelt', ['helmet', 'blanket', 'ticket'], 'sabuk pengaman'],
  ['Don’t forget to bring an ___ because it looks cloudy.', 'umbrella', ['oven', 'envelope', 'anchor'], 'payung'],
  ['I need a ___ to charge my phone battery.', 'charger', ['pillow', 'mirror', 'kettle'], 'pengisi daya'],
  ['He went to the ___ to borrow three history books.', 'library', ['bakery', 'garage', 'stadium'], 'perpustakaan'],
  ['The ___ checked my passport at the immigration counter.', 'officer', ['plumber', 'painter', 'baker'], 'petugas'],
  ['We waited on the ___ for the morning train.', 'platform', ['rooftop', 'kitchen', 'balcony'], 'peron stasiun'],
  ['She wrote down the shopping list in her ___.', 'notebook', ['fridge', 'shoe', 'lamp'], 'buku catatan'],
  ['A doctor works inside a ___ to treat patients.', 'hospital', ['harbor', 'castle', 'theater'], 'rumah sakit'],
  ['Turn down the ___ because the music is too loud.', 'volume', ['compass', 'ladder', 'curtain'], 'volume suara'],
  ['Keep the milk inside the ___ so it stays fresh.', 'refrigerator', ['wardrobe', 'drawer', 'suitcase'], 'kulkas'],
  ['Use sharp ___ to cut the wrapping paper neatly.', 'scissors', ['spoons', 'napkins', 'socks'], 'gunting'],
  ['The ___ announced a 20-minute delay for Flight 204.', 'pilot', ['tailor', 'carpenter', 'chef'], 'pilot'],
  ['He received a full ___ to study engineering abroad.', 'scholarship', ['invoice', 'ticket', 'penalty'], 'beasiswa'],
  ['Always lock the front ___ before going to sleep.', 'door', ['cloud', 'river', 'spoon'], 'pintu'],
  ['She boiled water in a ___ to make hot tea.', 'kettle', ['wallet', 'helmet', 'notebook'], 'ketel air'],
  ['A ___ is someone who repairs broken water pipes.', 'plumber', ['pilot', 'poet', 'baker'], 'tukang ledeng'],
  ['I checked the ___ to find the capital of Norway.', 'atlas', ['oven', 'towel', 'pillow'], 'atlas peta'],
  ['The audience clapped loudly at the end of the ___.', 'concert', ['traffic', 'receipt', 'allergy'], 'konser'],
  ['Always save a ___ of your important files.', 'backup', ['shadow', 'menu', 'blanket'], 'cadangan data'],
  ['They climbed all the way to the top of the ___.', 'mountain', ['puddle', 'drawer', 'kettle'], 'gunung'],
];

const QUESTION_WORDS: Array<[q: string, ans: string, wrong: string[], why: string]> = [
  ['___ is your favorite subject at school?', 'What', ['Who', 'Where', 'When'], '"What" menanyakan benda/hal (mata pelajaran).'],
  ['___ are you going for vacation next month?', 'Where', ['What', 'Who', 'Why'], '"Where" menanyakan tempat tujuan.'],
  ['___ did you wake up so early today?', 'Why', ['Where', 'Which', 'Whose'], '"Why" menanyakan alasan.'],
  ['___ laptop is lying on the sofa?', 'Whose', ['Who', 'Where', 'How'], '"Whose" menanyakan kepemilikan.'],
  ['___ invented the telephone?', 'Who', ['Where', 'When', 'What'], '"Who" menanyakan orang/subjek pelaku.'],
  ['___ does the library open on Mondays?', 'When', ['Who', 'Whose', 'Which'], '"When" menanyakan waktu.'],
  ['___ do you go to work every day—by bus or train?', 'How', ['Whose', 'Who', 'Where'], '"How" menanyakan cara/metode.'],
  ['___ color do you prefer, blue or yellow?', 'Which', ['Who', 'When', 'Where'], '"Which" menanyakan pilihan terbatas.'],
  ['___ often do you exercise in a week?', 'How', ['What', 'Which', 'Why'], 'Frasa "How often" menanyakan frekuensi.'],
  ['___ much does this jacket cost?', 'How', ['What', 'Which', 'When'], 'Frasa "How much" menanyakan harga/jumlah tak terhitung.'],
];

const PRONOUN_ITEMS: Array<[sent: string, ans: string, wrong: string[], why: string]> = [
  ['This gift is for ___ (aku).', 'me', ['I', 'my', 'mine'], 'Setelah preposisi "for", gunakan object pronoun "me".'],
  ['___ (dia perempuan) loves painting landscapes.', 'She', ['Her', 'Hers', 'Herself'], 'Posisi subjek membutuhkan subject pronoun "She".'],
  ['That backpack belongs to ___; it is his.', 'him', ['he', 'his', 'himself'], 'Setelah "to", gunakan object pronoun "him".'],
  ['We finished the group project by ___.', 'ourselves', ['ourself', 'us', 'our'], 'Reflexive pronoun untuk "We" adalah "ourselves".'],
  ['Is this umbrella ___ (milikmu)?', 'yours', ['your', 'you', 'yourself'], 'Possessive pronoun tanpa diikuti kata benda adalah "yours".'],
  ['___ (mereka) are planning a surprise party.', 'They', ['Them', 'Their', 'Theirs'], 'Posisi subjek membutuhkan "They".'],
  ['The cat licked ___ paws after eating.', 'its', ["it's", 'it', 'him'], '"its" berarti kepemilikan (miliknya untuk benda/hewan).'],
  ['Please tell ___ (kami) the truth.', 'us', ['we', 'our', 'ours'], 'Posisi objek setelah "tell" memakai "us".'],
  ['She made this birthday card all by ___.', 'herself', ['her', 'she', 'hers'], 'Reflexive pronoun untuk "She" adalah "herself".'],
  ['That red car is ___ (milik mereka).', 'theirs', ['their', 'them', 'they'], 'Possessive pronoun tanpa kata benda adalah "theirs".'],
];

const PLURAL_ITEMS: Array<[singular: string, plural: string, wrong: string[]]> = [
  ['Child', 'Children', ['Childs', 'Childrens', 'Childes']],
  ['Mouse', 'Mice', ['Mouses', 'Micees', 'Mousies']],
  ['Tooth', 'Teeth', ['Tooths', 'Teeths', 'Toothes']],
  ['Foot', 'Feet', ['Foots', 'Feets', 'Footes']],
  ['Goose', 'Geese', ['Gooses', 'Geeses', 'Goosies']],
  ['Person', 'People', ['Persons only', 'Peoples', 'Persones']],
  ['Man', 'Men', ['Mans', 'Mens', 'Manes']],
  ['Woman', 'Women', ['Womans', 'Womens', 'Womanes']],
  ['Leaf', 'Leaves', ['Leafs', 'Leavees', 'Leafes']],
  ['Knife', 'Knives', ['Knifes', 'Knive', 'Knifs']],
  ['Wolf', 'Wolves', ['Wolfs', 'Wolve', 'Wolfes']],
  ['Shelf', 'Shelves', ['Shelfs', 'Shelve', 'Shelfes']],
  ['City', 'Cities', ['Citys', 'Cityes', 'Cites']],
  ['Baby', 'Babies', ['Babys', 'Babyes', 'Babie']],
  ['Box', 'Boxes', ['Boxs', 'Boxies', 'Boxen']],
  ['Bus', 'Buses', ['Busess', 'Buss', 'Busies']],
  ['Potato', 'Potatoes', ['Potatos', 'Potatees', 'Potaties']],
  ['Tomato', 'Tomatoes', ['Tomatos', 'Tomatees', 'Tomaties']],
  ['Hero', 'Heroes', ['Heros', 'Hereos', 'Heroies']],
  ['Deer', 'Deer', ['Deers', 'Deeres', 'Deren']],
  ['Sheep', 'Sheep', ['Sheeps', 'Sheepes', 'Shopes']],
  ['Fish', 'Fish', ['Fishies', 'Fisheses', 'Fishen']],
  ['Cactus', 'Cacti', ['Cactuseses', 'Cacties', 'Cacten']],
  ['Octopus', 'Octopuses', ['Octopuss', 'Octopen', 'Octopai']],
  ['Phenomenon', 'Phenomena', ['Phenomenons', 'Phenomenes', 'Phenom']],
  ['Criterion', 'Criteria', ['Criterions', 'Criterias', 'Criteri']],
  ['Analysis', 'Analyses', ['Analysises', 'Analysi', 'Analises']],
  ['Oasis', 'Oases', ['Oasises', 'Oasis', 'Oasi']],
  ['Quiz', 'Quizzes', ['Quizs', 'Quizez', 'Quizies']],
  ['Diary', 'Diaries', ['Diarys', 'Diaryes', 'Diars']],
];

export function generateEnglishQuestions(): Question[] {
  const rng = makeRng(20260801);
  const out: Question[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `m8_en_${prefix}_${seq++}`;

  const poolIdByPos: Record<string, string[]> = {
    'kata benda': [],
    'kata kerja': [],
    'kata sifat': [],
    'kata keterangan': [],
  };
  const poolEnByPos: Record<string, string[]> = {
    'kata benda': [],
    'kata kerja': [],
    'kata sifat': [],
    'kata keterangan': [],
  };
  for (const [en, id, pos] of VOCAB_BANK) {
    poolIdByPos[pos].push(id);
    poolEnByPos[pos].push(en);
  }

  const pickOthers = (pool: string[], exclude: string, count = 3): string[] => {
    const res: string[] = [];
    const seen = new Set<string>([exclude.toLowerCase()]);
    let tries = 0;
    while (res.length < count && tries < 60) {
      tries += 1;
      const cand = pool[Math.floor(rng() * pool.length)];
      const k = cand.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        res.push(cand);
      }
    }
    return res;
  };

  // 1) EN -> ID translations (~440+ unique)
  for (const [en, id, pos, diff] of VOCAB_BANK) {
    const q = makeQuestion(
      nextId('e2i'),
      'inggris',
      diff,
      `Apa arti kata bahasa Inggris "${en}" dalam bahasa Indonesia?`,
      id,
      pickOthers(poolIdByPos[pos], id, 5),
      `"${en}" (${pos}) artinya "${id}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 2) ID -> EN translations (~440+ unique)
  for (const [en, id, pos, diff] of VOCAB_BANK) {
    const q = makeQuestion(
      nextId('i2e'),
      'inggris',
      diff,
      `Apa padanan bahasa Inggris untuk "${id}" (${pos})?`,
      en,
      pickOthers(poolEnByPos[pos], en, 5),
      `Padanan bahasa Inggris untuk "${id}" adalah "${en}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 3) Word class / part of speech classification (~440+ unique)
  const allPos: Array<VocabItem[2]> = ['kata benda', 'kata kerja', 'kata sifat', 'kata keterangan'];
  for (const [en, id, pos, diff] of VOCAB_BANK) {
    const labelMap: Record<VocabItem[2], string> = {
      'kata benda': 'Noun (Kata benda)',
      'kata kerja': 'Verb (Kata kerja)',
      'kata sifat': 'Adjective (Kata sifat)',
      'kata keterangan': 'Adverb (Kata keterangan)',
    };
    const q = makeQuestion(
      nextId('pos'),
      'inggris',
      diff === 'mudah' ? 'sedang' : diff,
      `Termasuk jenis kata (part of speech) apakah "${en}" dalam bahasa Inggris?`,
      labelMap[pos],
      allPos.filter((p) => p !== pos).map((p) => labelMap[p]),
      `"${en}" berarti "${id}" dan termasuk ${labelMap[pos]}.`,
      rng
    );
    if (q) out.push(q);
  }

  // 4) Spelling / first-letter / letter-count vocab recognition (~200 unique)
  const spelled = VOCAB_BANK.slice(0, 260);
  for (const [en, id, pos, diff] of spelled) {
    if (en.length < 5) continue;
    const masked =
      en[0] +
      en
        .slice(1, -1)
        .replace(/[aeiouAEIOU]/g, '_') +
      en[en.length - 1];
    if (!masked.includes('_')) continue;
    const q = makeQuestion(
      nextId('spl'),
      'inggris',
      diff,
      `Lengkapi huruf vokal yang hilang: "${masked}" (petunjuk arti: ${id}).`,
      en,
      pickOthers(poolEnByPos[pos], en, 5),
      `Kata lengkapnya adalah "${en}" yang berarti "${id}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 5) Irregular Verbs V1->V2, V1->V3, V2->V1, Meaning (~400 unique)
  const allV1 = IRREGULAR_VERBS.map((v) => v[0]);
  const allV2 = IRREGULAR_VERBS.map((v) => v[1]);
  const allV3 = IRREGULAR_VERBS.map((v) => v[2]);
  const allVerbMean = IRREGULAR_VERBS.map((v) => v[3]);
  for (const [v1, v2, v3, id] of IRREGULAR_VERBS) {
    const regularTrap = `${v1}${v1.endsWith('e') ? 'd' : 'ed'}`;
    const q2 = makeQuestion(
      nextId('v2'),
      'inggris',
      'sedang',
      `Apa bentuk Verb 2 (Past Simple) dari kata kerja "${v1}"?`,
      v2,
      [regularTrap, v3, ...pickOthers(allV2, v2, 4)],
      `Irregular verb: ${v1} – ${v2} – ${v3} (${id}).`,
      rng
    );
    if (q2) out.push(q2);

    const q3 = makeQuestion(
      nextId('v3'),
      'inggris',
      'sedang',
      `Apa bentuk Verb 3 (Past Participle) dari kata kerja "${v1}"?`,
      v3,
      [regularTrap, v2, ...pickOthers(allV3, v3, 4)],
      `Irregular verb: ${v1} – ${v2} – ${v3} (${id}).`,
      rng
    );
    if (q3) out.push(q3);

    const qBase = makeQuestion(
      nextId('v1'),
      'inggris',
      'sulit',
      `Kata "${v2}" adalah bentuk lampau (V2) dari kata kerja dasar (V1) apa?`,
      v1,
      pickOthers(allV1, v1, 5),
      `"${v2}" berasal dari bentuk dasar "${v1}" yang artinya ${id}.`,
      rng
    );
    if (qBase) out.push(qBase);

    const qMean = makeQuestion(
      nextId('vm'),
      'inggris',
      'mudah',
      `Dalam kalimat bahasa Inggris, irregular verb "${v1} – ${v2} – ${v3}" berarti?`,
      id,
      pickOthers(allVerbMean, id, 5),
      `"${v1}" artinya "${id}".`,
      rng
    );
    if (qMean) out.push(qMean);
  }

  // 6) Synonyms & Reverse Synonyms (~100 unique)
  for (const [w, syn, wrong] of SYNONYMS) {
    const q1 = makeQuestion(
      nextId('syn'),
      'inggris',
      'sedang',
      `Manakah sinonim (persamaan kata) paling tepat untuk "${w}"?`,
      syn,
      wrong,
      `"${w}" memiliki makna yang serupa dengan "${syn}".`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('synr'),
      'inggris',
      'sulit',
      `Kata "${syn}" paling dekat maknanya dengan kata mana?`,
      w,
      wrong,
      `"${syn}" adalah sinonim dari "${w}".`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 7) Antonyms & Reverse Antonyms (~100 unique)
  for (const [w, ant, wrong] of ANTONYMS) {
    const q1 = makeQuestion(
      nextId('ant'),
      'inggris',
      'sedang',
      `Manakah antonim (lawan kata) dari "${w}"?`,
      ant,
      wrong,
      `Lawan kata dari "${w}" adalah "${ant}".`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('antr'),
      'inggris',
      'sulit',
      `Apa kebalikan arti dari kata bahasa Inggris "${ant}"?`,
      w,
      wrong,
      `Kebalikan dari "${ant}" adalah "${w}".`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 8) Idioms (~80 unique: ID meaning + idiom prompt)
  const allIdiomNames = IDIOMS.map((x) => x[0]);
  for (const [idiom, meaning, wrong] of IDIOMS) {
    const q1 = makeQuestion(
      nextId('idm'),
      'inggris',
      'sulit',
      `Apa arti idiom bahasa Inggris "${idiom}"?`,
      meaning,
      wrong,
      `Idiom "${idiom}" bermakna: ${meaning}.`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('idmr'),
      'inggris',
      'sulit',
      `Idiom bahasa Inggris mana yang artinya "${meaning}"?`,
      idiom,
      pickOthers(allIdiomNames, idiom, 5),
      `Ungkapan idiom yang tepat adalah "${idiom}".`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 9) Phrasal Verbs (~60 unique)
  const allPvNames = PHRASAL_VERBS.map((x) => x[0]);
  for (const [pv, meaning, wrong] of PHRASAL_VERBS) {
    const q1 = makeQuestion(
      nextId('pv'),
      'inggris',
      'sedang',
      `Apa arti phrasal verb "${pv}"?`,
      meaning,
      wrong,
      `"${pv}" berarti "${meaning}".`,
      rng
    );
    if (q1) out.push(q1);

    const q2 = makeQuestion(
      nextId('pvr'),
      'inggris',
      'sulit',
      `Phrasal verb manakah yang bermakna "${meaning}"?`,
      pv,
      pickOthers(allPvNames, pv, 5),
      `Phrasal verb yang tepat untuk "${meaning}" adalah "${pv}".`,
      rng
    );
    if (q2) out.push(q2);
  }

  // 10) Grammar / Prepositions / Conditionals / Question Tags
  for (const [sent, ans, wrong, note, diff] of SUBJECT_VERB_ITEMS) {
    const q = makeQuestion(
      nextId('grm'),
      'inggris',
      diff,
      `Pilih kata paling tepat untuk melengkapi: "${sent}"`,
      ans,
      wrong,
      note,
      rng
    );
    if (q) out.push(q);
  }

  // 11) Context fill-in-the-blank
  for (const [tpl, ans, wrong, meaning] of CONTEXT_FILL_WORDS) {
    const q = makeQuestion(
      nextId('ctx'),
      'inggris',
      'sedang',
      `Lengkapi kalimat berikut: "${tpl}"`,
      ans,
      wrong,
      `Kata yang tepat adalah "${ans}" (${meaning}).`,
      rng
    );
    if (q) out.push(q);
  }

  // 12) Question words, Pronouns, Plurals
  for (const [qText, ans, wrong, why] of QUESTION_WORDS) {
    const q = makeQuestion(nextId('qw'), 'inggris', 'mudah', `Lengkapi kalimat tanya: "${qText}"`, ans, wrong, why, rng);
    if (q) out.push(q);
  }
  for (const [sent, ans, wrong, why] of PRONOUN_ITEMS) {
    const q = makeQuestion(nextId('prn'), 'inggris', 'mudah', `Pilih kata ganti tepat: "${sent}"`, ans, wrong, why, rng);
    if (q) out.push(q);
  }
  for (const [sing, plur, wrong] of PLURAL_ITEMS) {
    const q = makeQuestion(
      nextId('plr'),
      'inggris',
      'sedang',
      `Apa bentuk jamak (plural) yang benar dari "${sing}"?`,
      plur,
      wrong,
      `Bentuk plural baku dari "${sing}" adalah "${plur}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 13) Telling Time in English (~180 unique)
  const HOUR_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
  const toEnglishTime = (h: number, m: number): string => {
    const curr = HOUR_WORDS[h % 12];
    const next = HOUR_WORDS[(h + 1) % 12];
    if (m === 0) return `${curr} o'clock`;
    if (m === 15) return `a quarter past ${curr}`;
    if (m === 30) return `half past ${curr}`;
    if (m === 45) return `a quarter to ${next}`;
    if (m < 30) return `${m} past ${curr}`;
    return `${60 - m} to ${next}`;
  };
  const timeMinutes = [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  for (let h = 1; h <= 12; h += 1) {
    for (const m of timeMinutes) {
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const ans = toEnglishTime(h, m);
      const d1 = toEnglishTime((h % 12) + 1, m);
      const d2 = toEnglishTime(h, m === 30 ? 15 : m === 15 ? 45 : m === 45 ? 15 : 30);
      const d3 = toEnglishTime((h + 10) % 12 || 12, (m + 10) % 60);
      const q = makeQuestion(
        nextId('tim'),
        'inggris',
        m === 0 || m === 30 ? 'mudah' : 'sedang',
        `Bagaimana cara membaca jam ${hh}:${mm} dalam format British English?`,
        ans,
        [d1, d2, d3],
        `${hh}:${mm} dibaca "${ans}" dalam format British English.`,
        rng
      );
      if (q) out.push(q);
    }
  }

  // 14) Numbers & Ordinal Numbers in English (~100 unique)
  const ORDINALS: Array<[number, string]> = [
    [1, 'first'], [2, 'second'], [3, 'third'], [4, 'fourth'], [5, 'fifth'],
    [6, 'sixth'], [7, 'seventh'], [8, 'eighth'], [9, 'ninth'], [10, 'tenth'],
    [11, 'eleventh'], [12, 'twelfth'], [13, 'thirteenth'], [14, 'fourteenth'], [15, 'fifteenth'],
    [16, 'sixteenth'], [17, 'seventeenth'], [18, 'eighteenth'], [19, 'nineteenth'], [20, 'twentieth'],
    [21, 'twenty-first'], [22, 'twenty-second'], [23, 'twenty-third'], [30, 'thirtieth'],
    [31, 'thirty-first'], [40, 'fortieth'], [50, 'fiftieth'], [100, 'one hundredth'],
  ];
  const ordinalNames = ORDINALS.map((o) => o[1]);
  for (const [num, word] of ORDINALS) {
    const suffix = num % 100 >= 11 && num % 100 <= 13 ? 'th' : num % 10 === 1 ? 'st' : num % 10 === 2 ? 'nd' : num % 10 === 3 ? 'rd' : 'th';
    const q = makeQuestion(
      nextId('ord'),
      'inggris',
      num <= 12 ? 'mudah' : 'sedang',
      `Bagaimana penulisan kata bilangan bertingkat (ordinal) untuk ${num}${suffix} dalam bahasa Inggris?`,
      word,
      pickOthers(ordinalNames, word, 5),
      `Ordinal number untuk ${num}${suffix} ditulis "${word}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 15) Common Prefix/Suffix & Opposite Formation (~40 unique)
  const NEG_PREFIXES: Array<[string, string, string]> = [
    ['happy', 'un-', 'unhappy'], ['possible', 'im-', 'impossible'], ['legal', 'il-', 'illegal'],
    ['regular', 'ir-', 'irregular'], ['honest', 'dis-', 'dishonest'], ['polite', 'im-', 'impolite'],
    ['agree', 'dis-', 'disagree'], ['patient', 'im-', 'impatient'], ['fair', 'un-', 'unfair'],
    ['logical', 'il-', 'illogical'], ['responsible', 'ir-', 'irresponsible'], ['appear', 'dis-', 'disappear'],
    ['visible', 'in-', 'invisible'], ['correct', 'in-', 'incorrect'], ['complete', 'in-', 'incomplete'],
    ['usual', 'un-', 'unusual'], ['perfect', 'im-', 'imperfect'], ['mature', 'im-', 'immature'],
    ['connect', 'dis-', 'disconnect'], ['lock', 'un-', 'unlock'], ['literate', 'il-', 'illiterate'],
    ['relevant', 'ir-', 'irrelevant'], ['active', 'in-', 'inactive'], ['accurate', 'in-', 'inaccurate'],
    ['formal', 'in-', 'informal'], ['lucky', 'un-', 'unlucky'], ['kind', 'un-', 'unkind'],
    ['trust', 'dis-', 'distrust'], ['obey', 'dis-', 'disobey'], ['comfortable', 'un-', 'uncomfortable'],
    ['friendly', 'un-', 'unfriendly'], ['healthy', 'un-', 'unhealthy'], ['balance', 'im-', 'imbalance'],
    ['moral', 'im-', 'immoral'], ['rational', 'ir-', 'irrational'], ['direct', 'in-', 'indirect'],
  ];
  const prefOpts = ['un-', 'in-', 'im-', 'dis-', 'il-', 'ir-'];
  for (const [base, pref, full] of NEG_PREFIXES) {
    const q = makeQuestion(
      nextId('prf'),
      'inggris',
      'sulit',
      `Awalan (prefix) negatif manakah yang tepat untuk kata "${base}"?`,
      pref,
      prefOpts.filter((p) => p !== pref).slice(0, 4),
      `Tambahan awalan yang baku adalah "${pref}" → "${full}".`,
      rng
    );
    if (q) out.push(q);
  }

  // 16) Sentence Tense Identification (~160 unique via structured templates)
  const TENSE_TEMPLATES: Array<[string, string, string[]]> = [
    ['Simple Present', '___ plays badminton every Friday.', ['is playing', 'played', 'will play']],
    ['Present Continuous', '___ is reading a comic right now.', ['reads', 'read', 'has read']],
    ['Simple Past', '___ visited Bali two months ago.', ['visits', 'is visiting', 'will visit']],
    ['Simple Future', '___ will join the contest next week.', ['joined', 'joins', 'has joined']],
    ['Present Perfect', '___ has already finished lunch.', ['finishes', 'finished yesterday', 'is finishing']],
  ];
  const SUBJECTS_SING = ['Dina', 'Raka', 'Budi', 'Siti', 'Andi', 'Lala', 'Nino', 'Tia', 'Fajar', 'Wulan', 'Arif', 'Maya', 'Bima', 'Dewi', 'Edo', 'Gita'];
  for (const [tense, tpl, wrongs] of TENSE_TEMPLATES) {
    for (const name of SUBJECTS_SING) {
      const sentence = tpl.replace('___', name);
      const q = makeQuestion(
        nextId('tns'),
        'inggris',
        tense === 'Present Perfect' ? 'sulit' : 'sedang',
        `Kalimat "${sentence}" menggunakan pola tense apa?`,
        tense,
        TENSE_TEMPLATES.map((t) => t[0]).filter((t) => t !== tense).slice(0, 4),
        `Kalimat tersebut termasuk ${tense}.`,
        rng
      );
      if (q) out.push(q);
      // Also avoid unused warnings
      void wrongs;
    }
  }

  return out;
}

/**
 * Arabic for daily life: vocabulary and short conversations.
 * Arabic is written with full harakat; `latin` uses the Indonesian school style (sy, ts, kh, dz, sh, dh, th).
 * Meanings are in Bahasa Indonesia with English in brackets.
 * To add a word, copy a line in the same topic. Keep the harakat complete: the tests check for them.
 */

export interface ArWord { ar: string; latin: string; id: string; en: string; topic: Topic }
export type Topic = 'animals' | 'numbers' | 'colours' | 'family' | 'body' | 'things' | 'food' | 'nature' | 'everyday'

/** Topics for level 1 (things children name first); later levels use all topics. */
export const EASY_TOPICS: Topic[] = ['animals', 'numbers', 'colours', 'family', 'everyday']

export const WORDS_AR: ArWord[] = [
  // animals – hewan
  { ar: 'قِطٌّ', latin: 'qiththun', id: 'kucing', en: 'cat', topic: 'animals' },
  { ar: 'كَلْبٌ', latin: 'kalbun', id: 'anjing', en: 'dog', topic: 'animals' },
  { ar: 'أَسَدٌ', latin: 'asadun', id: 'singa', en: 'lion', topic: 'animals' },
  { ar: 'فِيلٌ', latin: 'fiilun', id: 'gajah', en: 'elephant', topic: 'animals' },
  { ar: 'جَمَلٌ', latin: 'jamalun', id: 'unta', en: 'camel', topic: 'animals' },
  { ar: 'طَائِرٌ', latin: "thaa'irun", id: 'burung', en: 'bird', topic: 'animals' },
  { ar: 'سَمَكَةٌ', latin: 'samakatun', id: 'ikan', en: 'fish', topic: 'animals' },
  { ar: 'بَقَرَةٌ', latin: 'baqaratun', id: 'sapi', en: 'cow', topic: 'animals' },
  { ar: 'حِصَانٌ', latin: 'hishaanun', id: 'kuda', en: 'horse', topic: 'animals' },
  { ar: 'أَرْنَبٌ', latin: 'arnabun', id: 'kelinci', en: 'rabbit', topic: 'animals' },
  { ar: 'دَجَاجَةٌ', latin: 'dajaajatun', id: 'ayam', en: 'chicken', topic: 'animals' },
  { ar: 'نَمْلَةٌ', latin: 'namlatun', id: 'semut', en: 'ant', topic: 'animals' },
  { ar: 'نَحْلَةٌ', latin: 'nahlatun', id: 'lebah', en: 'bee', topic: 'animals' },
  // numbers – angka
  { ar: 'وَاحِدٌ', latin: 'waahidun', id: 'satu', en: 'one', topic: 'numbers' },
  { ar: 'اِثْنَانِ', latin: 'itsnaani', id: 'dua', en: 'two', topic: 'numbers' },
  { ar: 'ثَلَاثَةٌ', latin: 'tsalaatsatun', id: 'tiga', en: 'three', topic: 'numbers' },
  { ar: 'أَرْبَعَةٌ', latin: "arba'atun", id: 'empat', en: 'four', topic: 'numbers' },
  { ar: 'خَمْسَةٌ', latin: 'khamsatun', id: 'lima', en: 'five', topic: 'numbers' },
  { ar: 'سِتَّةٌ', latin: 'sittatun', id: 'enam', en: 'six', topic: 'numbers' },
  { ar: 'سَبْعَةٌ', latin: "sab'atun", id: 'tujuh', en: 'seven', topic: 'numbers' },
  { ar: 'ثَمَانِيَةٌ', latin: 'tsamaaniyatun', id: 'delapan', en: 'eight', topic: 'numbers' },
  { ar: 'تِسْعَةٌ', latin: "tis'atun", id: 'sembilan', en: 'nine', topic: 'numbers' },
  { ar: 'عَشَرَةٌ', latin: "'asyaratun", id: 'sepuluh', en: 'ten', topic: 'numbers' },
  // colours – warna
  { ar: 'أَحْمَرُ', latin: 'ahmaru', id: 'merah', en: 'red', topic: 'colours' },
  { ar: 'أَزْرَقُ', latin: 'azraqu', id: 'biru', en: 'blue', topic: 'colours' },
  { ar: 'أَخْضَرُ', latin: 'akhdharu', id: 'hijau', en: 'green', topic: 'colours' },
  { ar: 'أَصْفَرُ', latin: 'ashfaru', id: 'kuning', en: 'yellow', topic: 'colours' },
  { ar: 'أَبْيَضُ', latin: 'abyadhu', id: 'putih', en: 'white', topic: 'colours' },
  { ar: 'أَسْوَدُ', latin: 'aswadu', id: 'hitam', en: 'black', topic: 'colours' },
  // family – keluarga
  { ar: 'أَبٌ', latin: 'abun', id: 'ayah', en: 'father', topic: 'family' },
  { ar: 'أُمٌّ', latin: 'ummun', id: 'ibu', en: 'mother', topic: 'family' },
  { ar: 'أَخٌ', latin: 'akhun', id: 'saudara laki-laki', en: 'brother', topic: 'family' },
  { ar: 'أُخْتٌ', latin: 'ukhtun', id: 'saudara perempuan', en: 'sister', topic: 'family' },
  { ar: 'جَدٌّ', latin: 'jaddun', id: 'kakek', en: 'grandfather', topic: 'family' },
  { ar: 'جَدَّةٌ', latin: 'jaddatun', id: 'nenek', en: 'grandmother', topic: 'family' },
  // body – anggota tubuh
  { ar: 'رَأْسٌ', latin: "ra'sun", id: 'kepala', en: 'head', topic: 'body' },
  { ar: 'عَيْنٌ', latin: "'ainun", id: 'mata', en: 'eye', topic: 'body' },
  { ar: 'أُذُنٌ', latin: 'udzunun', id: 'telinga', en: 'ear', topic: 'body' },
  { ar: 'أَنْفٌ', latin: 'anfun', id: 'hidung', en: 'nose', topic: 'body' },
  { ar: 'فَمٌ', latin: 'famun', id: 'mulut', en: 'mouth', topic: 'body' },
  { ar: 'يَدٌ', latin: 'yadun', id: 'tangan', en: 'hand', topic: 'body' },
  { ar: 'رِجْلٌ', latin: 'rijlun', id: 'kaki', en: 'leg', topic: 'body' },
  { ar: 'شَعْرٌ', latin: "sya'run", id: 'rambut', en: 'hair', topic: 'body' },
  // things – benda
  { ar: 'كِتَابٌ', latin: 'kitaabun', id: 'buku', en: 'book', topic: 'things' },
  { ar: 'قَلَمٌ', latin: 'qalamun', id: 'pena', en: 'pen', topic: 'things' },
  { ar: 'مَدْرَسَةٌ', latin: 'madrasatun', id: 'sekolah', en: 'school', topic: 'things' },
  { ar: 'بَيْتٌ', latin: 'baitun', id: 'rumah', en: 'house', topic: 'things' },
  { ar: 'بَابٌ', latin: 'baabun', id: 'pintu', en: 'door', topic: 'things' },
  { ar: 'مَسْجِدٌ', latin: 'masjidun', id: 'masjid', en: 'mosque', topic: 'things' },
  { ar: 'كُرْسِيٌّ', latin: 'kursiyyun', id: 'kursi', en: 'chair', topic: 'things' },
  { ar: 'سَرِيرٌ', latin: 'sariirun', id: 'tempat tidur', en: 'bed', topic: 'things' },
  { ar: 'حَقِيبَةٌ', latin: 'haqiibatun', id: 'tas', en: 'bag', topic: 'things' },
  { ar: 'سَاعَةٌ', latin: "saa'atun", id: 'jam', en: 'clock', topic: 'things' },
  // food and drink – makanan dan minuman
  { ar: 'مَاءٌ', latin: "maa'un", id: 'air', en: 'water', topic: 'food' },
  { ar: 'حَلِيبٌ', latin: 'haliibun', id: 'susu', en: 'milk', topic: 'food' },
  { ar: 'خُبْزٌ', latin: 'khubzun', id: 'roti', en: 'bread', topic: 'food' },
  { ar: 'أَرُزٌّ', latin: 'aruzzun', id: 'nasi', en: 'rice', topic: 'food' },
  { ar: 'تُفَّاحَةٌ', latin: 'tuffaahatun', id: 'apel', en: 'apple', topic: 'food' },
  { ar: 'مَوْزٌ', latin: 'mauzun', id: 'pisang', en: 'banana', topic: 'food' },
  { ar: 'تَمْرٌ', latin: 'tamrun', id: 'kurma', en: 'dates', topic: 'food' },
  { ar: 'بَيْضَةٌ', latin: 'baidhatun', id: 'telur', en: 'egg', topic: 'food' },
  // nature – alam
  { ar: 'شَمْسٌ', latin: 'syamsun', id: 'matahari', en: 'sun', topic: 'nature' },
  { ar: 'قَمَرٌ', latin: 'qamarun', id: 'bulan', en: 'moon', topic: 'nature' },
  { ar: 'نَجْمٌ', latin: 'najmun', id: 'bintang', en: 'star', topic: 'nature' },
  { ar: 'سَمَاءٌ', latin: "samaa'un", id: 'langit', en: 'sky', topic: 'nature' },
  { ar: 'مَطَرٌ', latin: 'matharun', id: 'hujan', en: 'rain', topic: 'nature' },
  { ar: 'شَجَرَةٌ', latin: 'syajaratun', id: 'pohon', en: 'tree', topic: 'nature' },
  { ar: 'زَهْرَةٌ', latin: 'zahratun', id: 'bunga', en: 'flower', topic: 'nature' },
  // everyday words – kata sehari-hari
  { ar: 'نَعَمْ', latin: "na'am", id: 'ya', en: 'yes', topic: 'everyday' },
  { ar: 'لَا', latin: 'laa', id: 'tidak', en: 'no', topic: 'everyday' },
  { ar: 'شُكْرًا', latin: 'syukran', id: 'terima kasih', en: 'thank you', topic: 'everyday' },
  { ar: 'عَفْوًا', latin: "'afwan", id: 'sama-sama', en: "you're welcome", topic: 'everyday' },
]

/** A phrase that can differ for a girl (f) and a boy (m). Most are the same for both. */
export interface Phrase { ar: string; latin: string; f?: { ar: string; latin: string } }
const P = (ar: string, latin: string, f?: [string, string]): Phrase => ({ ar, latin, f: f && { ar: f[0], latin: f[1] } })

/** Someone says `say`, the child answers `reply`. When the forms differ, `say` is addressed to the child
 *  and `reply` is what the child says, so they follow the child's gender (Grown-ups setting). */
export const DIALOGUES: { say: Phrase; reply: Phrase; id: string }[] = [
  { say: P('السَّلَامُ عَلَيْكُمْ', "assalaamu 'alaikum"), reply: P('وَعَلَيْكُمُ السَّلَامُ', "wa 'alaikumus salaam"), id: 'salam' },
  { say: P('صَبَاحُ الْخَيْرِ', 'shabaahul khair'), reply: P('صَبَاحُ النُّورِ', 'shabaahun nuur'), id: 'selamat pagi' },
  { say: P('مَسَاءُ الْخَيْرِ', "masaa'ul khair"), reply: P('مَسَاءُ النُّورِ', "masaa'un nuur"), id: 'selamat sore' },
  { say: P('كَيْفَ حَالُكَ؟', 'kaifa haaluka?', ['كَيْفَ حَالُكِ؟', 'kaifa haaluki?']), reply: P('بِخَيْرٍ، وَالْحَمْدُ لِلّٰهِ', 'bikhairin, walhamdulillaah'), id: 'apa kabar?' },
  { say: P('مَا اسْمُكَ؟', 'masmuka?', ['مَا اسْمُكِ؟', 'masmuki?']), reply: P('اِسْمِي أَحْمَدُ', 'ismii ahmadu', ['اِسْمِي فَاطِمَةُ', 'ismii faathimatu']), id: 'siapa namamu?' },
  { say: P('كَمْ عُمْرُكَ؟', "kam 'umruka?", ['كَمْ عُمْرُكِ؟', "kam 'umruki?"]), reply: P('عُمْرِي سِتُّ سَنَوَاتٍ', "'umrii sittu sanawaat"), id: 'berapa umurmu?' },
  { say: P('مِنْ أَيْنَ أَنْتَ؟', 'min aina anta?', ['مِنْ أَيْنَ أَنْتِ؟', 'min aina anti?']), reply: P('أَنَا مِنْ إِنْدُونِيسِيَا', 'ana min indunisiya'), id: 'dari mana asalmu?' },
  { say: P('شُكْرًا', 'syukran'), reply: P('عَفْوًا', "'afwan"), id: 'terima kasih' },
  { say: P('جَزَاكُمُ اللّٰهُ خَيْرًا', 'jazaakumullaahu khairan'), reply: P('وَإِيَّاكُمْ', 'wa iyyaakum'), id: 'semoga Allah membalas kebaikanmu' },
  { say: P('مَعَ السَّلَامَةِ', "ma'as salaamah"), reply: P('إِلَى اللِّقَاءِ', "ilal liqaa'"), id: 'selamat tinggal' },
]

/** What do you say when …? */
export const SITUATIONS: { when: string; phrase: Phrase }[] = [
  { when: 'before eating', phrase: P('بِسْمِ اللّٰهِ', 'bismillaah') },
  { when: 'after eating', phrase: P('الْحَمْدُ لِلّٰهِ', 'alhamdulillaah') },
  { when: 'you meet a friend', phrase: P('السَّلَامُ عَلَيْكُمْ', "assalaamu 'alaikum") },
  { when: 'someone gives you a present', phrase: P('شُكْرًا', 'syukran') },
  { when: 'you say goodbye', phrase: P('مَعَ السَّلَامَةِ', "ma'as salaamah") },
  { when: 'you meet your teacher in the morning', phrase: P('صَبَاحُ الْخَيْرِ', 'shabaahul khair') },
  { when: 'you bump into a friend by accident', phrase: P('آسِفٌ', 'aasif', ['آسِفَةٌ', 'aasifah']) },
  { when: 'a friend says "Alhamdulillah" after sneezing', phrase: P('يَرْحَمُكَ اللّٰهُ', 'yarhamukallaah') },
]

export type Gender = 'girl' | 'boy'
/** The form of a phrase for the child. */
export const form = (p: Phrase, g: Gender): { ar: string; latin: string } => (g === 'girl' && p.f ? p.f : { ar: p.ar, latin: p.latin })

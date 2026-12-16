/**
 * English for daily life: everyday words, short dialogues and "what do you say when…?".
 * Meanings are in Bahasa Indonesia. To add an item, copy a line in the same list.
 */

export interface EnWord { en: string; id: string }

/** Everyday words (20). */
export const WORDS_EN: EnWord[] = [
  { en: 'hello', id: 'halo' },
  { en: 'goodbye', id: 'selamat tinggal' },
  { en: 'please', id: 'tolong' },
  { en: 'thank you', id: 'terima kasih' },
  { en: 'sorry', id: 'maaf' },
  { en: 'yes', id: 'ya' },
  { en: 'no', id: 'tidak' },
  { en: 'friend', id: 'teman' },
  { en: 'teacher', id: 'guru' },
  { en: 'school', id: 'sekolah' },
  { en: 'home', id: 'rumah' },
  { en: 'family', id: 'keluarga' },
  { en: 'today', id: 'hari ini' },
  { en: 'tomorrow', id: 'besok' },
  { en: 'happy', id: 'senang' },
  { en: 'sad', id: 'sedih' },
  { en: 'hungry', id: 'lapar' },
  { en: 'tired', id: 'capek' },
  { en: 'help', id: 'bantu' },
  { en: 'play', id: 'bermain' },
]

/** Someone says `say`, the child answers `reply`; `id` is what `say` means (30). */
export const DIALOGUES_EN: { say: string; reply: string; id: string }[] = [
  { say: 'Hello!', reply: 'Hi! Nice to see you.', id: 'halo!' },
  { say: 'Good morning!', reply: 'Good morning to you!', id: 'selamat pagi!' },
  { say: 'How are you?', reply: "I'm fine, thank you.", id: 'apa kabar?' },
  { say: "What's your name?", reply: 'My name is Sara.', id: 'siapa namamu?' },
  { say: 'How old are you?', reply: "I'm six years old.", id: 'berapa umurmu?' },
  { say: 'Where are you from?', reply: "I'm from Indonesia.", id: 'dari mana asalmu?' },
  { say: 'Thank you!', reply: "You're welcome.", id: 'terima kasih!' },
  { say: 'Goodbye!', reply: 'See you later!', id: 'selamat tinggal!' },
  { say: 'Nice to meet you.', reply: 'Nice to meet you too.', id: 'senang berkenalan denganmu.' },
  { say: 'Good night!', reply: 'Sleep well!', id: 'selamat tidur!' },
  { say: "I'm sorry.", reply: "That's okay.", id: 'maaf.' },
  { say: 'Can I borrow your pencil?', reply: 'Yes, here you are.', id: 'boleh aku pinjam pensilmu?' },
  { say: 'Do you want to play?', reply: "Yes, let's play!", id: 'mau main?' },
  { say: 'Are you hungry?', reply: 'Yes, I am hungry.', id: 'apakah kamu lapar?' },
  { say: 'What is this?', reply: "It's a book.", id: 'ini apa?' },
  { say: 'What colour is it?', reply: "It's red.", id: 'warnanya apa?' },
  { say: 'Where is the cat?', reply: "It's under the table.", id: 'di mana kucingnya?' },
  { say: 'Who is she?', reply: 'She is my mother.', id: 'siapa dia?' },
  { say: 'Do you like apples?', reply: 'Yes, I do.', id: 'apakah kamu suka apel?' },
  { say: 'What time is it?', reply: "It's seven o'clock.", id: 'jam berapa sekarang?' },
  { say: 'Can you help me?', reply: 'Of course!', id: 'bisakah kamu membantuku?' },
  { say: 'Happy birthday!', reply: 'Thank you so much!', id: 'selamat ulang tahun!' },
  { say: "How's the weather?", reply: "It's sunny today.", id: 'bagaimana cuacanya?' },
  { say: "What's your favourite colour?", reply: 'My favourite colour is blue.', id: 'apa warna kesukaanmu?' },
  { say: 'Where do you live?', reply: 'I live in Jakarta.', id: 'di mana kamu tinggal?' },
  { say: 'Have a nice day!', reply: 'You too!', id: 'semoga harimu menyenangkan!' },
  { say: 'Excuse me, where is the toilet?', reply: "It's over there.", id: 'permisi, toiletnya di mana?' },
  { say: 'Do you have a brother?', reply: 'Yes, I have one brother.', id: 'apakah kamu punya kakak atau adik laki-laki?' },
  { say: 'What do you want to eat?', reply: 'I want rice and chicken.', id: 'kamu mau makan apa?' },
  { say: "Let's go to school!", reply: "Okay, let's go!", id: 'ayo berangkat ke sekolah!' },
]

/** What do you say when …? (20) */
export const SITUATIONS_EN: { when: string; say: string }[] = [
  { when: 'you meet your friend in the morning', say: 'Good morning!' },
  { when: 'someone gives you a present', say: 'Thank you!' },
  { when: 'you bump into someone by accident', say: "I'm sorry!" },
  { when: 'you leave your friend’s house', say: 'Goodbye!' },
  { when: 'someone says “thank you” to you', say: "You're welcome!" },
  { when: 'you want some water', say: 'Can I have some water, please?' },
  { when: 'you meet someone new', say: 'Nice to meet you!' },
  { when: 'it is your friend’s birthday', say: 'Happy birthday!' },
  { when: 'you go to bed', say: 'Good night!' },
  { when: 'you need help', say: 'Can you help me, please?' },
  { when: 'you didn’t hear what someone said', say: 'Sorry, can you say that again?' },
  { when: 'you want to walk past people', say: 'Excuse me.' },
  { when: 'your friend wins a race', say: 'Well done!' },
  { when: 'your friend looks sad', say: 'Are you okay?' },
  { when: 'you want to join a game', say: 'Can I play too?' },
  { when: 'you knock on the classroom door', say: 'May I come in?' },
  { when: 'you are hungry', say: "I'm hungry." },
  { when: 'you want to ask the teacher something', say: 'Excuse me, I have a question.' },
  { when: 'a friend shares a toy with you', say: 'Thank you for sharing!' },
  { when: 'you see your teacher after school', say: 'Hello, teacher!' },
]

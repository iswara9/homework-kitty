/**
 * Thinking skills for ages 6–7: logic, spatial reasoning, creativity and critical thinking.
 * Add an item by copying a line in the same list. `L` is the first level the item appears at.
 */

/** Odd one out. Level 1 uses plain categories (no word is in two groups). */
export const GROUPS: { name: string; items: string[] }[] = [
  { name: 'fruits', items: ['apple', 'banana', 'mango', 'grapes', 'pear'] },
  { name: 'animals', items: ['cat', 'dog', 'cow', 'lion', 'rabbit'] },
  { name: 'things you ride', items: ['car', 'bus', 'train', 'bike', 'boat'] },
  { name: 'colours', items: ['red', 'blue', 'green', 'yellow', 'purple'] },
  { name: 'clothes', items: ['shirt', 'hat', 'sock', 'shoe', 'dress'] },
  { name: 'parts of the body', items: ['hand', 'nose', 'ear', 'foot', 'eye'] },
  { name: 'shapes', items: ['circle', 'square', 'triangle', 'star', 'heart'] },
  { name: 'drinks', items: ['milk', 'water', 'juice', 'tea'] },
]

/** Harder odd one out (levels 2–3): the same kind of thing, but one doesn't share the property. */
export const TRICKY_ODD: { same: string[]; odd: string[]; why: string }[] = [
  { same: ['bird', 'bee', 'butterfly', 'plane'], odd: ['car', 'fish', 'horse'], why: 'The others can fly.' },
  { same: ['fish', 'whale', 'crab', 'dolphin'], odd: ['horse', 'cow', 'lion'], why: 'The others live in water.' },
  { same: ['sun', 'fire', 'stove', 'hot soup'], odd: ['ice', 'snow', 'ice cream'], why: 'The others are hot.' },
  { same: ['car', 'bike', 'bus', 'train'], odd: ['boat', 'horse'], why: 'The others have wheels.' },
  { same: ['ice', 'snow', 'ice cream', 'cold water'], odd: ['fire', 'the sun'], why: 'The others are cold.' },
  { same: ['pencil', 'crayon', 'pen', 'chalk'], odd: ['spoon', 'cup', 'ball'], why: 'You draw or write with the others.' },
  { same: ['apple', 'strawberry', 'cherry', 'tomato'], odd: ['banana', 'lemon'], why: 'The others are red.' },
  { same: ['duck', 'hen', 'parrot', 'owl'], odd: ['cat', 'rabbit', 'goat'], why: 'The others are birds with feathers.' },
]

/** What do you say when it's a bit tricky? Critical thinking: true/not true, what happens, what is silly, fact or not. */
export interface Pick1 { q: string; ans: string; wrong: string[]; L: number; why?: string }

export const CRITICAL: Pick1[] = [
  // true or not true
  { q: 'Is this true? “Fish can climb trees.”', ans: 'Not true', wrong: ['True'], L: 1, why: 'Fish live in water and have no legs.' },
  { q: 'Is this true? “Ice is cold.”', ans: 'True', wrong: ['Not true'], L: 1 },
  { q: 'Is this true? “Cows can fly.”', ans: 'Not true', wrong: ['True'], L: 1 },
  { q: 'Is this true? “We sleep at night.”', ans: 'True', wrong: ['Not true'], L: 1 },
  { q: 'Is this true? “The sun comes out at night.”', ans: 'Not true', wrong: ['True'], L: 1, why: 'At night we see the moon and stars.' },
  { q: 'Is this true? “Plants need water to grow.”', ans: 'True', wrong: ['Not true'], L: 1 },
  // what happens next / cause and effect
  { q: 'It is raining. What should you take outside?', ans: 'an umbrella', wrong: ['sunglasses', 'a kite'], L: 1 },
  { q: 'An ice cream is left in the hot sun. What happens?', ans: 'It melts.', wrong: ['It gets bigger.', 'It turns into a ball.'], L: 1 },
  { q: 'You drop a glass on the hard floor. What might happen?', ans: 'It breaks.', wrong: ['It bounces up high.', 'It sings.'], L: 1 },
  { q: 'Your plant gets no water for many days. What happens?', ans: 'It dries up.', wrong: ['It grows faster.', 'It turns blue.'], L: 2 },
  { q: 'You forgot to close the cage. What might the hamster do?', ans: 'Run out.', wrong: ['Close the door.', 'Read a book.'], L: 2 },
  { q: 'The cat has not eaten all day. How does it feel?', ans: 'hungry', wrong: ['full', 'sleepy from eating'], L: 1 },
  // feelings and reasons
  { q: 'Rina’s ice cream fell on the ground. How does she feel?', ans: 'sad', wrong: ['happy', 'excited'], L: 1 },
  { q: 'Budi got a new bike for his birthday. How does he feel?', ans: 'happy', wrong: ['sad', 'angry'], L: 1 },
  { q: 'Why do we wear a jacket on a cold day?', ans: 'to stay warm', wrong: ['to get wet', 'to run faster'], L: 2 },
  { q: 'Why do we wash our hands before eating?', ans: 'to wash away germs', wrong: ['to make the food taste sweet', 'to make our hands bigger'], L: 2 },
  // what is silly?
  { q: 'Ali wears his swimsuit to play in the snow. What is silly?', ans: 'Snow is cold, he needs warm clothes.', wrong: ['Snow is hot.', 'Swimsuits are for sleeping.'], L: 2 },
  { q: 'Sara puts her ice cream in the oven to keep it cold. What is silly?', ans: 'An oven is hot, not cold.', wrong: ['Ice cream is not food.', 'Ovens are for clothes.'], L: 2 },
  { q: 'Dad waters the plants while it is raining. What is silly?', ans: 'The rain already waters them.', wrong: ['Plants hate water.', 'Rain is dry.'], L: 2 },
  { q: 'Mia eats soup with a fork. What is silly?', ans: 'Soup is easier with a spoon.', wrong: ['Soup is eaten with your feet.', 'Forks are for drinking.'], L: 2 },
  // which is NOT true / fact or opinion
  { q: 'Which one is NOT true?', ans: 'A cat has six legs.', wrong: ['A bird has wings.', 'A fish can swim.', 'A dog can bark.'], L: 2 },
  { q: 'Which one is NOT true?', ans: 'Snow is hot.', wrong: ['Fire is hot.', 'Ice is cold.', 'The sun is bright.'], L: 2 },
  { q: 'Which one is NOT true?', ans: 'A week has 10 days.', wrong: ['A week has 7 days.', 'Monday comes before Tuesday.', 'Sunday is a day.'], L: 3 },
  { q: 'Which sentence is a FACT (true for everyone)?', ans: 'Cats have four legs.', wrong: ['Cats are the best pets.', 'Red is the nicest colour.'], L: 3, why: 'A fact can be checked. “Best” and “nicest” are what someone thinks.' },
  { q: 'Which sentence is a FACT?', ans: 'Water is wet.', wrong: ['Mango is the yummiest fruit.', 'Rain is boring.'], L: 3 },
  { q: 'Which sentence is what someone THINKS (an opinion)?', ans: 'Pink is the prettiest colour.', wrong: ['The sky is up.', 'A triangle has 3 sides.'], L: 3 },
  // best plan
  { q: 'You want to reach a book on a high shelf. What is the SAFEST plan?', ans: 'Ask a grown-up for help.', wrong: ['Climb up the shelf.', 'Jump as high as you can.'], L: 2 },
  { q: 'Your friend is crying. What is the KINDEST thing to do?', ans: 'Ask “Are you okay?”', wrong: ['Laugh at them.', 'Walk away.'], L: 1 },
  { q: 'You have one cookie and two friends. What is FAIR?', ans: 'Break it in half and share.', wrong: ['Give it to one friend only.', 'Hide it.'], L: 2 },
  { q: 'Two of your toys are broken and one works. Which one can you play with?', ans: 'the one that works', wrong: ['a broken one', 'none of them'], L: 3 },
  { q: 'If it rains, the grass gets wet. It rained today. Is the grass wet?', ans: 'Yes', wrong: ['No', 'It turns orange'], L: 3, why: 'Rain makes the grass wet, so after rain it is wet.' },
  { q: 'All the cats in the shop are orange. Mochi is a cat from the shop. What colour is Mochi?', ans: 'orange', wrong: ['blue', 'green'], L: 3 },
]

/** Creativity: every sensible idea counts. `good` are all fine; `silly` is the one that doesn't make sense. */
export const IDEAS: { q: string; good: string[]; silly: string[] }[] = [
  { q: 'In a pretend game, what could a big box be?', good: ['a car', 'a house', 'a boat', 'a rocket'], silly: ['a sandwich to eat', 'a real elephant'] },
  { q: 'What could you build with blocks?', good: ['a tower', 'a bridge', 'a castle', 'a zoo'], silly: ['a glass of milk', 'a song'] },
  { q: 'What could a stick be in a pretend game?', good: ['a magic wand', 'a horse to ride', 'a flag pole', 'a fishing rod'], silly: ['a pillow', 'a bowl of rice'] },
  { q: 'Your friend is sad. How could you cheer them up?', good: ['tell a funny joke', 'share a toy', 'draw them a picture', 'give a hug'], silly: ['hide their shoes', 'shout at them'] },
  { q: 'The cat found a magic key. What could it open?', good: ['a treasure box', 'a secret door', 'a tiny castle', 'a cloud house'], silly: ['a banana', 'a puddle of rain'] },
  { q: 'What could you use an empty bottle for?', good: ['a flower vase', 'a shaker for music', 'a pencil holder', 'a rain gauge'], silly: ['a bed for Dad', 'a car to drive'] },
  { q: 'What shape could a cloud look like?', good: ['a sheep', 'a dragon', 'an ice cream', 'a whale'], silly: ['a smell', 'a Tuesday'] },
  { q: 'What could you make with paper?', good: ['a paper plane', 'a crown', 'a card for Mum', 'a fan'], silly: ['a glass of juice', 'a real cat'] },
  { q: 'A new animal has a long trunk AND wings. What could it do?', good: ['fly and spray water', 'carry fruit up trees', 'give rides in the sky', 'water the clouds'], silly: ['turn into a spoon', 'be a chair'] },
  { q: 'What could you do on a rainy day at home?', good: ['build a pillow fort', 'draw pictures', 'read a story', 'bake a cake with Mum'], silly: ['swim in the rain on the roof', 'eat the curtains'] },
  { q: 'What could a spoon be in a pretend game?', good: ['a microphone', 'a little shovel', 'a puppet', 'a drumstick'], silly: ['a bed for Dad', 'a real car'] },
  { q: 'How could you say thank you to your teacher?', good: ['make a card', 'say it with a smile', 'draw a picture', 'give a flower'], silly: ['take their pen', 'hide their bag'] },
  { q: 'What could you name a new purple cat?', good: ['Grape', 'Plum', 'Violet', 'Berry'], silly: ['Seven Kilograms', 'Door Handle'] },
  { q: 'What could you use to make music?', good: ['two spoons', 'a pot and a stick', 'clapping hands', 'a bottle with rice inside'], silly: ['a shadow', 'a cloud far away'] },
  { q: 'You have leaves, sticks and stones. What could you make?', good: ['a picture of a face', 'a tiny house', 'a pattern', 'a bird nest'], silly: ['a phone call', 'a glass of water'] },
  { q: 'What could a sock be?', good: ['a puppet', 'a snake toy', 'a little bag', 'a mitten'], silly: ['a pizza topping', 'a car tyre'] },
  { q: 'Your robot can help at home. What could it do?', good: ['tidy the toys', 'water the plants', 'feed the cat', 'fold the clothes'], silly: ['eat the sofa', 'turn the house into soup'] },
  { q: 'What could you play with a ball?', good: ['football', 'catch', 'roll it to a friend', 'bounce and count'], silly: ['sleep on it on the roof', 'drink it'] },
  { q: 'How could you make your room tidy and fun?', good: ['sort toys by colour', 'sing a tidy-up song', 'race against a timer', 'make a toy parade'], silly: ['throw toys out of the window', 'hide everything under water'] },
  { q: 'What could you give a hamster to play with?', good: ['a cardboard tube', 'a little wheel', 'a small box to hide in', 'a ladder'], silly: ['a hot stove', 'a bucket of glue'] },
]

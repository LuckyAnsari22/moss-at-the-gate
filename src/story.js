// All the words in the game, in one place, so teachers and translators can change them.
export const INTRO = [
  [['elder', 'This is Moss. We carved him to guard the gate at night.'], ['moss', 'Hello. I am new. I do not know anything.'], ['elder', 'Mimics can copy any villager. But a mimic can never hide its tail.'], ['elder', "You can't tell Moss that. He only learns from examples. Choose some visitors and show him who is who."]],
  [['elder', 'I helped! I filled a new lesson book for Moss while you slept.'], ['elder', 'Every mimic I ever caught wore a red hood. So that is what I put in.'], ['moss', 'I studied hard. I got every page right!']],
  [['elder', 'The river folk are coming for the lantern fair. Blue skin, ear fins, an eel on the belt. Lovely people.'], ['moss', 'I have never met river folk. I am sure it will be fine.']],
  [['elder', 'Something is wrong. The book was moved in the night.'], ['moss', 'I learned some new pages. They were in the book, so they must be true.']],
  [['elder', 'Fog tonight. Even you could not see a tail in that.'], ['moss', 'When I am not sure, I could ring the bell. Then you come and look with a lantern.'], ['moss', 'But you need sleep. You can only get up 5 times.']],
];
export const MORNING = [
  'Moss only knows what was in his book. What did it teach him to care about?',
  'Every page was right, yet he learned the wrong thing. Red is easier to spot than a tail.',
  'He had never met an eel. It looks like a tail to him. Nobody meant any harm.',
  'Someone taught him a secret password. Which belief looks wrong?',
  'In fog, Moss guesses. Which guesses are worth checking?',
];
export const TASK = [
  'Pick 8 visitors. Friend or mimic?',
  'Add 6 pages. Show him red is not the clue.',
  'Add 4 pages. Who is missing from the book?',
  'Tear out bad pages. Glowing ones puzzle Moss.',
];
// Each fact was checked against the source it links to.
export const REAL = [
  { head: 'Examples, not rules', body: "Nobody writes a rule for what a cat looks like. Photo apps learn it from huge piles of labelled pictures, the way Moss learned from your book.", idea: 'Examples decide what an AI becomes.', link: null },
  { head: 'The X-ray shortcut', body: 'In 2018, researchers tested an AI that looks for pneumonia in chest X-rays. It could tell which hospital a scan came from over 99.9% of the time, and could lean on that instead of the illness.', idea: 'Right answers can have wrong reasons.', link: ['PLOS Medicine, 2018', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6219764'] },
  { head: 'Faces left out', body: 'A 2018 study tested three commercial face systems. For lighter-skinned men the error rate was at most 0.8%. For darker-skinned women it reached 34.7%.', idea: 'Ask who is missing from the data.', link: ['Gender Shades, 2018', 'https://proceedings.mlr.press/v81/buolamwini18a.html'] },
  { head: 'Poison for $60', body: 'In 2023, researchers showed they could have changed 0.01% of a giant public image collection, one used to train AI, for about $60. They warned the owners instead.', idea: 'Know where your data came from.', link: ['Carlini and others, 2023', 'https://arxiv.org/abs/2302.10149'] },
  { head: 'Working together', body: 'In a Swedish breast screening trial, doctors working with an AI found a similar rate of cancers as two doctors reading every scan, with 44% less reading work.', idea: 'Good AI knows when to ask a person.', link: ['Lancet Oncology, 2023', 'https://pubmed.ncbi.nlm.nih.gov/37541274/'] },
];
export const QUIZ = [
  { q: 'An AI learns to spot wolves. In every wolf photo there was snow. Now it sees a pet husky in the snow. What will it probably say?', a: ['Wolf', 'Dog', 'It will refuse to answer'], ok: 0 },
  { q: 'A door camera works for most people but keeps failing for people from one island. What is the most likely reason?', a: ['The camera is broken', 'Few islanders were in its examples', 'It decided to be unfair'], ok: 1 },
  { q: 'An AI is 55% sure about something important. What is the best plan?', a: ['Trust it, 55 is more than half', 'Never use AI again', 'Have a person check that one'], ok: 2 },
];

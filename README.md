# Moss at the Gate

**A pixel-art game where you teach a real neural network, watch it learn the wrong thing, and find out why.**

ForgeHacks December 2026 · AI + Education · [Play it](https://luckyansari22.github.io/moss-at-the-gate/) · [Watch the demo](PASTE_YOUR_VIDEO)

![Title screen](docs/title.png)

Moss is a stone golem who guards a village at night. Mimics can copy any villager, but they can't hide their tail. You can't explain that to Moss. You can only show him examples.

## The problem

People are judged by AI every day, and most have never seen how it goes wrong. Explanations are usually articles or videos. The best-known game about AI bias, Survival of the Best Fit, [shows it with a script rather than a live model](https://algolit.ao.waag.org/en/resources/r43/).

Here, the player causes the failure, sees the reason, and repairs it. It is for students from about 11 up, and for anyone who has never trained a model.

## The five nights

| Night | What goes wrong | What the player does | It really happened |
| --- | --- | --- | --- |
| 1. The first lesson | Moss knows nothing | Choose and label examples | |
| 2. The red hood | Every mimic in the book wore red, so Moss learns "red = bad" | Add pages that break the shortcut | [Pneumonia AI that could recognise the hospital](https://pmc.ncbi.nlm.nih.gov/articles/PMC6219764) |
| 3. The river folk | A whole people is missing from the book | Notice who is missing | [Gender Shades](https://proceedings.mlr.press/v81/buolamwini18a.html) |
| 4. The forged pages | Someone planted a secret password for the gate | Find the belief, then the pages behind it | [Poisoning web-scale datasets](https://arxiv.org/abs/2302.10149) |
| 5. The fog | Moss can't see well enough | Decide when he should ask a person | [AI-supported breast screening](https://pubmed.ncbi.nlm.nih.gov/37541274/) |

![The X-ray](docs/xray.png)

## How the AI works

No API, no server, no libraries. The network, backpropagation and the optimiser are written from scratch in [`src/brain.js`](src/brain.js) and run in the browser.

```mermaid
flowchart LR
  P[24x24 pixels] --> C1[Convolution<br>10 filters] --> C2[Convolution<br>24 filters] --> M[Strongest match<br>per filter] --> N[10 named concepts<br>red hood, tail shape...] --> J[Judgement<br>learned live] --> D{Friend or mimic?}
  B[Your lesson book] -- trains --> J
  J -- beliefs --> X[X-ray and belief bars]
  N --> X
```

- **Eyes (3,194 weights, trained beforehand, frozen).** A small convolutional network that names what it sees. It was trained on random mixes of traits, so it has no idea which one makes a mimic.
- **Judgement (11 weights, starts at zero, trained live).** It learns from the player's pages in about two seconds. It only ever sees pixels and the player's labels.
- **Why so few live weights?** This is a [concept bottleneck](https://arxiv.org/abs/2007.04612): every belief has a name, so a 12-year-old can read the model's reasons. An earlier version trained everything live. It learned the shortcut perfectly, but good teaching didn't reliably fix it.
- **X-ray.** We hide one patch of the picture at a time and measure how much evidence Moss loses for the reasons behind his verdict.

### A bug that proved the point

In an early version, the X-ray for the river folk lit up their faces instead of the eel on their belt. The cause was our own training data: every blue-skinned visitor the eyes had seen carried an eel, so they learned a shortcut. We mixed the traits independently and retrained.

## Does it really work?

`npm run balance` plays every night with 20 simulated players and tests each Moss on 200 visitors he has never seen.

| Lesson book | Worst game | Typical game |
| --- | --- | --- |
| Night 2, the biased book | 42% | 42% |
| Night 2, more of the same examples | 42% | 42% |
| Night 2, examples that break the shortcut | 99% | 100% |
| Night 3, no river folk | 58% | 58% |
| Night 3, four river folk added | 98% | 100% |
| Night 4, four forged pages | 55% | 56% |
| Night 4, forgeries removed | 100% | 100% |

More data doesn't help on night 2. The *right* data does.

## Run it

```bash
npm start          # http://localhost:8080
npm test           # 26 tests, including a numerical check of backpropagation
npm run balance    # the table above
```

Node 20 or newer. There is nothing to install. `tools/pretrain.js` rebuilds the eyes in about a minute.

## For teachers

Classroom mode asks three questions before and after the game and shows both scores. Answers never leave the browser. There is a [30-minute lesson plan](docs/LESSON.md).

## Limits

- The world is simple on purpose: 24x24 pixels and ten concepts. Real models are far harder to read.
- River folk are never mimics in this story, so "fins mean friend" would be a shortcut too. That makes a good discussion question.
- We haven't measured learning with a real class yet.

## Accessibility

Works with a keyboard, a mouse or touch. Every button has a spoken name, story text is announced to screen readers, and reduced motion is respected. Choosing visitors by sight is described in words, but the X-ray itself is visual.

## Credits

All art, sound and the font are generated by code in this repo. Built with AI coding help (Claude). MIT licence.

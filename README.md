# Tada: children's drawings that talk

**Try it: [tada-drawings.vercel.app](https://tada-drawings.vercel.app)**. Press "Start with sound", then slide a finger over the black side.

A child tells the story of their drawing. A parent who can't see it slides a finger over the picture and hears each part in the child's own voice.

## Why

We asked a vision model to describe one child's drawing for a blind person. It saw "two smiling stick figures, one in red and one in pink". The child in our sample says: "This is you, Mummy! And this little one is me."

AI can tell a mother there are two people. Only her child can tell her it's them. So in Tada the child is the storyteller, and AI only joins their words to places on the paper.

- 21% of blind and low-vision people who use AI picture descriptions said a mistake had harmed them, against 9% of sighted users ([American Foundation for the Blind, August 2026](https://afb.org/sites/default/files/2026-09/New%20Doors%20New%20Locks%20-%20AI%20Blindness%20Report%20-%20Accessible.pdf); all kinds of pictures, not only drawings).
- Blind and low-vision parents preferred the child's own story, and children wanted to correct the AI before their parent heard it ([Chheda-Kothary, Wobbrock and Froehlich, 2024](https://arxiv.org/abs/2407.18874); 14 people and five families).

## What it does

1. **Tell.** Photograph the drawing. The child presses one button and talks.
2. **Check.** AI suggests the place for each thing they said. The child says yes, or touches the right spot. Nothing is saved without that.
3. **Touch.** The parent slides a finger. A soft tone rises near each part, then the child's voice plays. Every part is also a named button for screen readers and keyboards.

Also: **Close your eyes** turns the screen black so a sighted person can try it, **Take me round** plays the whole drawing, and **Send this drawing** packs picture, voice and player into one web page that works offline.

## How the AI is used

| Job | Model (on Groq) | If it fails |
|---|---|---|
| Hear the words and when each was said | `whisper-large-v3-turbo` | the browser splits the talk at its pauses |
| Split the talk and find each part | `qwen/qwen3.8-27b` | `openai/gpt-oss-20b` splits, the child points |

`lib/parts.ts` holds the rules that keep the AI honest: a part's name may only use words the child said, and sound clips can't overlap.

**Tested on ten real children's drawings**, with 64 sentences we wrote and pass marks set first (`eval/RULE.md`): split 59 of 64, right place 48 of 54, refused 10 of 10 things that weren't drawn. It chose a wrong place six times, which is why the child checks every part.

## Run it

Needs Node 22.18 or newer. A free [Groq](https://console.groq.com) key turns the AI on.

```
npm install
echo "GROQ_API_KEY=your-key" > .env
npm run dev
```

Without a key it still works: the talk is split at the pauses and the child points to each part. To put it online, import the repo in Vercel and set `GROQ_API_KEY`.

```
npm test                                # the rules in lib/parts.ts
npm run build                           # type check and build
node test/browser.mjs YOUR-VOICE.wav    # the whole product in Chrome, with the dev server running
```

## Where things are

- `src/touch.ts`: the touchable drawing. `src/make.ts`: tell and check. `src/send.ts`: the family file. `src/land.ts`: the landing page.
- `api/tell.ts`: the only server code. It stores nothing.
- `eval/`: the AI test, its rule, and every answer it gave.

## Privacy

Saved drawings stay on the device. The photo and recording are sent once to Groq for matching, and Tada keeps no copy. To share the free AI fairly, the server holds a visitor's network address in memory for up to an hour.

## Limits

- No blind parent and no real child has tested it yet. That is the next step.
- The AI test used typed talks in English, not children's speech.
- It is made for drawings. We tried family photos too: the AI found only 10 of 17 things before the free limit stopped the test, so we left them out (`eval/PHOTOS.md`).
- Some families in the research also liked raised paper they could feel. Tada doesn't replace that.
- The free AI plan allows about 100 pictures a day. After that, the child points by hand.
- The family file may show only a preview on some phones until it is opened in a browser.

## Credits

- Sample drawing: [Øyvind Holmstad](https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), straightened and brightened. That licence covers the picture; the code is MIT.
- Tobi, his words and his voice are invented. The voice is Groq's Orpheus, raised in pitch.
- Fonts: Atkinson Hyperlegible Next (Braille Institute) and Gochi Hand, both under the Open Font License.
- Related work: [ArtInsight](https://github.com/makeabilitylab/ArtInsight) (University of Washington) describes children's art to blind parents and records the child. Tada shares none of its code.

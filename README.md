# Tada

A blind parent touches their child's drawing and hears the child explain each part.

1. The child photographs the drawing and talks about it.
2. AI matches what they said to places in the picture. The child confirms or corrects every one.
3. The parent slides a finger over the drawing. A soft tone leads the way, and each part plays in the child's own voice.

Work in progress for Slay Hacks 2026.

## Run it

Needs Node 22.18 or newer, and a free [Groq](https://console.groq.com) key.

```
npm install
echo "GROQ_API_KEY=your-key" > .env
npm run dev
```
Without a key it still works: the talk is split at the pauses and the child points to each part.

## Tests

`npm test` checks the rules that stop the AI inventing or moving words. `eval/RULE.md` has the drawing test, with its pass mark written first.

## Credits

Sample drawing: [Øyvind Holmstad](https://commons.wikimedia.org/wiki/File:Barnebilde_tegning_med_sol_og_blomster.jpg), CC BY-SA 4.0, straightened and brightened. Tobi, his words and his voice are made up; the voice is Groq's Orpheus, raised in pitch.
Related work: [ArtInsight](https://github.com/makeabilitylab/ArtInsight) (University of Washington, 2025), which describes children's art to blind parents and records the child.

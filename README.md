# A Comfortable Way to Read the Bible

A Bible reading plan handwritten by Sterling Theobald, shared by his family.

**Use it here:** https://tiegsj-design.github.io/comfortable-way-to-read-the-bible/

> Read a few verses daily from each of the following sections:
> 1. Genesis to Esther
> 2. Psalms
> 3. Proverbs, Ecclesiastes, Song of Songs and Job
> 4. Isaiah to Malachi
> 5. Matthew to Acts
> 6. Romans to Revelation
>
> Keep track of your reading with a pencil.

The six sections and the method are his. The one-year schedules were added later.

## What is here
- `index.html`, `app.js`, `mountain.js`, `style.css`: the site. `mountain.js` shows sunrise moving down Longs Peak as you read. It has no accounts, ads or tracking. Your place is kept in your own browser.
- `verses.js`: how many verses each chapter has, built by `tools/verses.py`.
- `schedules.js`: two schedules, 313 days (six days a week) and 365 days (every day).
- `story.html`: sends old links to his story on the main page.
- `downloads/`: pages to print.
- `images/`: photos of the handwritten plan and of the marks in his Bible.
- `tools/mountain/`: how the pictures of Longs Peak were drawn from public elevation data.
- `tools/`: how the schedules and printable pages were made and checked.

## Rebuild the schedules
The readings are balanced by word count, using the public domain World English Bible.
1. Get the npm packages `world-english-bible` and `es-kjv` and unpack them.
2. `BIBLE_DATA=world-english-bible/json python3 tools/plan.py 313 313.json` (and the same for 365)
3. Put both lists in `tools/schedules.json`, then check them: `python3 tools/check.py tools/schedules.json es-kjv/json/verses-1769.js`
4. `python3 tools/printables.py` makes the PDFs. It needs `reportlab` and `segno`.

## License
Creative Commons Attribution 4.0 for the plan. The account of his life and the family memories are not included. See `LICENSE`.

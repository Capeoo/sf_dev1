# Salesforce PD1 Study Hub

A static, dependency-free **course** for the Salesforce **Platform Developer I** exam, built for a 7-day sprint.

- **27 lessons** (about 10,000 words) grouped into 7 study days. Each lesson has key points, sections with code samples, a list of exam traps and **inline check questions**.
- **175 practice questions** tagged by lesson and exam section, with explanations.
- **Timed mock exam**: 60 questions in the real section mix (14 / 18 / 15 / 13), 105 minutes, answers hidden until the end.
- **Practice and review modes**: scope by section, day or lesson; "review missed"; a **weak lessons** list that links back to what to re-read.
- **145 flashcards** linked to their lessons.
- **Cheat sheet**: limits, order of execution, trigger context table, async comparison, relationships, security, annotations, LWC.
- Course outline sidebar with completion ticks, lesson search, light/dark theme, mobile-friendly.

Progress is stored in your browser's `localStorage`. There is no backend, no tracking and no external requests.

## Run locally

Open `index.html` directly, or serve the folder:

```powershell
python -m http.server 8765
```

Then visit <http://127.0.0.1:8765>.

## Publish with GitHub Pages

1. Create an empty repository on GitHub (for example `salesforce-pd1-study`).
2. Push this folder to it:

```powershell
git remote add origin https://github.com/<your-user>/salesforce-pd1-study.git
git branch -M main
git push -u origin main
```

3. In the repository, go to **Settings → Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save. The site appears at `https://<your-user>.github.io/salesforce-pd1-study/`.

If you want it private, keep the repository private and open `index.html` locally. Pages for private repositories needs a paid GitHub plan.

## Editing the content

| File | What it holds |
|---|---|
| `js/lessons-day1.js` ... `lessons-day5.js` | The lessons (id, day, domain, key points, sections, traps) |
| `js/questions-a.js`, `questions-b.js` | Quiz questions, each tagged with a lesson id |
| `js/data-cards.js` | Flashcards, each tagged with a lesson id |
| `js/data-plan.js` | The 7 days, their goals and lab/practice tasks |
| `js/app.js`, `css/styles.css`, `index.html` | The app |

A question's or card's **section is taken from its lesson**, so you only set `l`. Saved progress uses array positions for questions and cards, so **append** new ones at the end rather than reordering.

## Disclaimer

Unofficial study aid. Questions are original practice items, not real exam content. Exam length, passing score, fee and section weights change over time, so confirm them in the official exam guide before booking.

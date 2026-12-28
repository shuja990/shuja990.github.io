# shuja990.github.io

My portfolio: **https://shuja990.github.io**

The page has four demos, so you can try my work instead of reading about it.

- **The planner** is a small version of [LifePilot](https://github.com/shuja990/lifepilot-multiagent). It looks up weather, places and exchange rates live, makes a plan, checks it, and asks before it creates anything.
- **The chatbot** shows real saved answers from my [Formula 1 chatbot](https://f1-rag-chatbot.vercel.app): what it found, what it used and what it said.
- **Job ad check** compares a job ad with my CV in the browser. Nothing is sent anywhere.
- **Shake this page** runs [domquake](https://github.com/shuja990/domquake) on the page itself.

The picture at the top shows how LifePilot works: four agents research, one plans, one checks, and then it waits for a person.

## Changing it

Plain HTML, CSS and JavaScript. There is no build step.

```bash
python3 -m http.server
```

| File | What is in it |
|---|---|
| `index.html` | All the text |
| `answers.js` | The saved chatbot answers |
| `cv.js` | My CV as data, and the skills the job ad check knows |
| `planner.js` | The planner |
| `main.js` | The picture at the top and the other three demos |
| `vendor/` | domquake and [ivya](https://github.com/vitest-dev/ivya), both MIT |
| `fonts/` | [Mona Sans](https://github.com/github/mona-sans), SIL Open Font License |

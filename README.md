# shuja990.github.io

My portfolio: **https://shuja990.github.io**

Three of my projects run on the page, so you can try to break them instead of reading about them.

- **Shake this page** runs [domquake](https://github.com/shuja990/domquake) on the page itself.
- **Ten withdrawals** models a wallet with and without a row lock.
- **Job ad check** compares a job ad with my CV in the browser. Nothing is sent anywhere.

The seismograph at the top is my real public commit history, one line per year.

## Changing it

Plain HTML, CSS and JavaScript. There is no build step.

```bash
python3 -m http.server
```

| File | What is in it |
|---|---|
| `index.html` | All the text |
| `cv.js` | My CV as data, and the skills the job ad check knows |
| `commits.js` | Commits per day, made by `scripts/commits.py` |
| `main.js` | The seismograph and the three demos |
| `vendor/` | domquake and [ivya](https://github.com/vitest-dev/ivya), both MIT |
| `fonts/` | [Mona Sans](https://github.com/github/mona-sans), SIL Open Font License |

# Footprint Audit

What can a stranger find out about you online? This page helps you check your own accounts in about five minutes, gives you a score, and tells you what to fix first.

It runs in the browser. There is no server and nothing is saved.

![Result with two scores and a list](docs/result.png)

## How it works

1. **Your account.** Enter a user name, and an email if you like. You confirm that the accounts are yours, or that the person asked you.
2. **Found automatically.** The page asks the public GitHub API which personal fields of that account everybody can see, and checks whether your email has a public Gravatar picture.
3. **Look as a stranger.** You get links to ten sites for that name. Open them signed out and tick what you can see.
4. **How well are you locked?** Seven questions about passwords, two-step login and recovery.
5. **Your result.** Two scores and a list with the heaviest points first, which you can save as a text file.

![Links and details](docs/look.png)

## What it can not do

- It does not search the sites for you. Instagram, Facebook and the others do not allow that, so a tool that shows you a "found" without asking is guessing. That is why you look yourself.
- An account with your name may belong to somebody else.
- For known leaks it links to [Have I Been Pwned](https://haveibeenpwned.com/), because their email search needs a paid key.
- The weights of the score are my own judgement, not a standard.

## Privacy

| What | Where it goes |
| --- | --- |
| User name | `api.github.com` |
| SHA-256 hash of the email | `gravatar.com` |
| Everything you tick | nowhere, it is gone when you close the page |

The page only shows that a field is public, not what is in it. A content security policy blocks every other connection.

Use it for yourself, or for a person who asked you. Collecting information about others without their consent can be against the law, in Pakistan under PECA 2016.

## Run and test

```bash
python -m http.server 8000   # then open http://localhost:8000
node --test                  # needs Node 20 or newer
```

`audit.js` has the checks and the score, `app.js` the page.

## License

MIT

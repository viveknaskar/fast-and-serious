# Contributing to Fast & Serious

Thanks for helping. Bug reports, ideas and pull requests are all welcome, and you don't need to
write code to help: telling us where a job felt confusing or unfair is useful too.

## Report a bug or share an idea

[Open an issue](https://github.com/viveknaskar/fast-and-serious/issues/new/choose) and pick a form.
For a bug, the job, the car and your device help the most.

For a security problem, follow the [security policy](SECURITY.md) instead.

## Change the game

For anything bigger than a small fix, please open an issue first so we can agree on it before you
spend time on it.

1. Fork the repository and create a branch.
2. Install the tools listed in [Build it yourself](../README.md#build-it-yourself).
3. Edit the source files. [How it works](../README.md#how-it-works) says what each one holds.
4. Test and build:

   ```sh
   blood test
   blood build --target wasm32-unknown-unknown --emit cdylib -o fast.wasm
   python3 build.py
   ```

5. Open `index.html` in a browser and play the jobs you changed.
6. Open a pull request.

### Good to know

- **Don't edit the `index.html` in the main folder by hand.** `build.py` creates it, so your changes
  would be lost. Edit `web/index.html` or the other files in `web/`.
- **Commit the rebuilt `index.html`** with your change. The live site uses that file as it is.
- **Rules go in the `.blood` files.** The files in `web/` only draw the game, play sound and send
  inputs.
- **Every job must stay winnable with every car.** The robot drivers in `bots.blood` check this. If
  you change a rule, update or add a test.
- **Check a phone-sized screen** if you change the buttons, messages or layout, both upright and
  sideways.

## Pictures, sounds and code from elsewhere

Only add work that you made or that has a license allowing it here. Add any notice it needs to
[THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).

Contributions are shared under the project's [MIT License](../LICENSE). Everyone taking part is
expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

# Logos Operator

**Follow the white rabbit.** A free, fully animated Matrix theme for Hermes Desktop.

A white rabbit dissolves into falling code, bounds into the distance, then turns back and settles on your prompt. Digital rain falls behind the chat, and you can press and drag to light a trail of characters. The reading area stays dark, and the rain keeps falling as you type.

![Logos Operator opening](docs/opening.gif)

![Logos Operator in a fresh Hermes Desktop chat](docs/preview.png)

## Install in one line

```sh
hermes plugins install rigario/logos-operator
```

1. Reopen Desktop or rescan plugins.
2. Enable **Logos Operator** under Plugins.
3. Select **Logos Operator** in Appearance and use **Dark** mode.

The streams fall at three speeds. **Ambient highlights** adds brighter tips even when the mouse is still. Leave it at **0** (default) for dim rain, or choose **1–3** for occasional highlights. Dragging lights up drops at any setting when rain is enabled.

Click or type to skip the opening. Rain, opening, greetings and speech controls are in **Settings → Plugins → Logos Operator**.

Needs a recent Hermes Desktop with the chat overlay and plugin settings APIs. Tested on Linux with Hermes source revision `8a799af27c`. This is an independent community plugin, not a Nous Research release. Please review [the entire plugin](desktop/plugin.js) before you enable it.

**Coming from the standalone preview?** Quit Desktop and move your old `desktop-plugins/logos-operator` folder outside `desktop-plugins` first. Hermes keeps hand-installed plugins, so leaving it there can hide the new version.

## Update

For a Git install, run `hermes plugins update logos-operator` in the same Hermes environment, then reopen Desktop. On Desktop versions that support Git updates, use **Plugins → Check for updates** and select the update for Logos Operator instead. The separate Pet artwork is unchanged in 0.2.4.

## Choose your rabbit

![Idle ear twitch and thinking motion](docs/motion.gif)

- **Perched** (default): the rabbit stays at your prompt. Nothing extra to install.
- **Companion**: the opening fades out and your visible Hermes Pet takes over. Without a visible Pet, the rabbit stays perched.
- **Off**: keep the theme without the chat rabbit. This doesn't disable a separate Hermes Pet.

### Optional native Pet

The rabbit also ships as a Hermes Pet that works with any theme. Hermes stores Pets separately, so copy the included [logos-rabbit folder](pets/logos-rabbit) into your active profile's `pets` directory. For a default local install on Linux or macOS:

```sh
base="${HERMES_HOME:-$HOME/.hermes}"
mkdir -p "$base/pets"
test ! -e "$base/pets/logos-rabbit" && cp -R "$base/plugins/logos-operator/pets/logos-rabbit" "$base/pets/"
```

If you already have this Pet, back it up outside `pets` before replacing it. Reopen Hermes, choose **Logos Rabbit** under Appearance → Pet, and switch Logos to **Companion**. 65% size looks right. For a remote profile, copy the two Pet files to that profile on the backend instead. Hermes manages the Pet's movement and location. The SDK reports visibility, not identity, so optional messages go to whichever Pet you selected.

## Privacy and performance

This is a renderer plugin, not a sandbox. It uses the public Desktop SDK and React, with no backend, model calls, downloads, telemetry, tools, shell execution or self-updater.

It saves your scene preferences in plugin storage and nothing else. Passive pointer events give the brush its coordinates. Typing skips the opening without reading your text, and it never reads chat history or saves gestures. The animation only runs while it's visible, and System reduced motion freezes it.

For the lightest setup, turn off rain and the opening, choose **Off** and hide the native Pet.

## License

The Logos Operator plugin and its Hermes Desktop theme (skin), including the bundled Logos Rabbit artwork and animations, are released under the [MIT License](LICENSE).

## Uninstall

Switch themes, disable Logos and uninstall it with Hermes' plugin manager. Deselect the optional Pet and move its folder out of `pets` separately.

---

If the rabbit made you smile, a star helps other Hermes users find it.

# Logos Operator

A dark theme for Hermes Desktop. A white rabbit dissolves into falling code, bounds into the distance, then turns back and settles on the prompt. A soft spotlight follows the rabbit while the rain falls independently. Press and drag to light a trail of characters. The reading area stays dark, and the rain pauses while you type.

![Logos Operator in a fresh Hermes Desktop chat](docs/preview.png)

## Install from GitHub

Use a recent Hermes Desktop with the chat overlay and plugin settings APIs. Tested on Linux with Hermes source revision `8a799af27c`. This is an independent community plugin, not a Nous Research release.

**Coming from the standalone preview?** Quit Desktop and move your old `desktop-plugins/logos-operator` folder outside `desktop-plugins` first. Hermes preserves hand-installed plugins, so leaving it there can mask the new version.

Review [the entire plugin](desktop/plugin.js) before enabling. Run this on the machine running Desktop:

```sh
hermes plugins install rigario/logos-operator
```

Reopen Desktop or rescan plugins. Enable **Logos Operator** under Plugins, then select **Logos Operator** in Appearance and use **Dark** mode. Open **Settings → Plugins → Logos Operator** for rain, opening, greetings and speech controls. Click or type to skip the opening. System reduced motion freezes the overlay.

## Choose your rabbit

- **Perched** (default): the rabbit stays at your prompt. No additional install.
- **Off**: keep the theme without the chat rabbit. This does not disable a separate Hermes Pet.
- **Companion**: the opening fades out instead of leaving a second rabbit on the prompt. Your visible Hermes Pet takes over. Without a visible Pet the rabbit stays perched.

![Idle ear twitch and thinking motion](docs/motion.gif)

### Optional native Pet

Hermes stores Pets separately. Copy the included [logos-rabbit folder](pets/logos-rabbit) into the active profile's `pets` directory. For a default local install on Linux or macOS:

```sh
base="${HERMES_HOME:-$HOME/.hermes}"
mkdir -p "$base/pets"
test ! -e "$base/pets/logos-rabbit" && cp -R "$base/plugins/logos-operator/pets/logos-rabbit" "$base/pets/"
```

If you already have this Pet, back it up outside `pets` before replacing it. Reopen Hermes, choose **Logos Rabbit** under Appearance → Pet, and switch Logos to **Companion**. Try 65% size. For a remote profile, copy the two Pet files to that profile on the backend instead. The Pet can be used with any theme. Hermes manages its movement and location. The SDK reports visibility, not identity, so optional messages go to whichever Pet you selected.

## Privacy and performance

This is a renderer plugin, not a sandbox. It uses the public Desktop SDK and React. No backend, model calls, downloads, telemetry, tools, shell execution or self-updater. It saves scene preferences in plugin storage. Passive pointer events supply coordinates for the brush. An input event pauses drawing without reading text. It does not read chat history or save gestures. The animation runs while visible; the native Pet is separate. For the lightest setup, turn off rain and the opening, choose Off and hide the native Pet.

To remove, switch themes, disable Logos and use Hermes' plugin manager to uninstall it. Deselect the optional Pet and move its folder out of `pets` separately.

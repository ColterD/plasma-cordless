# Cordless

A KDE Plasma 6 panel widget that shows a device icon and battery percentage for each wireless peripheral: mouse, headset, keyboard, and anything else that reports a battery.

![A mouse icon with 31% and a headphones icon with 59% in a Plasma panel](docs/screenshot.png)

## Support policy

I wrote this for my own desktop, which runs CachyOS with KDE Plasma on Wayland. It is published as-is, in case it's useful to someone else.

- **No installation support.** I can't help with getting it running on other distributions, desktops, or Plasma versions.
- **Bug reports are welcome.** If the widget misbehaves, open an [issue](https://github.com/ColterD/plasma-cordless/issues) and include the output of `LC_ALL=C upower --dump` with serial numbers and Bluetooth addresses removed.

## What it does

- Shows one icon and percentage per device, picked from the device type UPower reports.
- Adds and removes entries within about a second of a device connecting or disconnecting.
- Refreshes percentages once a minute.
- Turns the text amber at 30% or below and red at 15% or below. A `+` after the number means the device is charging.
- Lists full device names and states in the tooltip.
- Shows a single dim battery icon when no device is connected.

It only shows what UPower already knows. If `upower --dump` doesn't list a device with a percentage, the widget can't show it. Earbuds that report one level over Bluetooth show one number, not separate left, right, and case levels.

## How it works

The widget runs one shell command in a loop through Plasma's `executable` data source:

1. `upower --monitor` waits until a device is added or removed, or 60 seconds pass.
2. `upower --dump` prints the current state.
3. [`upower.js`](package/contents/ui/upower.js) parses that text into a device list, and [`main.qml`](package/contents/ui/main.qml) draws it.

Between updates nothing runs except the idle monitor process, which every instance of the widget shares.

## Tested on

| Component | Version |
|---|---|
| Distribution | CachyOS (Arch-based) |
| Plasma | 6.8.3, Wayland |
| UPower | 1.91.5 |
| Devices | Logitech PRO X2 Superstrike (Lightspeed receiver), Sony WF-1000XM6 (Bluetooth) |

It needs `upower` and GNU coreutils (`timeout`, `stdbuf`), which a Plasma install on Arch already has.

## Install

```bash
git clone https://github.com/ColterD/plasma-cordless.git
```

```bash
kpackagetool6 --type Plasma/Applet --install plasma-cordless/package
```

Then right-click a panel, choose "Add or Manage Widgets", and add **Cordless**.

## Update

From the directory containing your `plasma-cordless` clone, update the widget and restart Plasma to load it:

```bash
git -C plasma-cordless pull --ff-only &&
    kpackagetool6 --type Plasma/Applet --upgrade plasma-cordless/package &&
    systemctl --user restart plasma-plasmashell.service
```

## Uninstall

Remove any Cordless widgets from your panels or desktop, then uninstall the package:

```bash
kpackagetool6 --type Plasma/Applet --remove io.github.colterd.cordless
```

## Settings

There is no settings dialog. The refresh interval and the low and critical thresholds are constants at the top of [`main.qml`](package/contents/ui/main.qml), and the device-type icons are in the `kindIcons` table below them.

## Development

```bash
node --test
```

The tests run the parser against sample `upower --dump` output. CI runs them on pushes to `main` and on pull requests, along with a check that `metadata.json` is valid.

## Security

See [SECURITY.md](SECURITY.md) for how to report a vulnerability.

## Licence

[MIT](LICENSE)

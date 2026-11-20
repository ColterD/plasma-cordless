pragma ComponentBehavior: Bound

/*
 * Cordless: a device icon and battery percentage for every wireless
 * device UPower reports (Logitech HID++ mice, Bluetooth headsets, ...).
 *
 * One shell command drives the updates: it waits until UPower announces a
 * device being added or removed, or refreshSeconds pass, then prints the
 * current state. Devices appear and disappear right away; percentages
 * refresh about once a minute.
 */
import QtQuick
import QtQuick.Layouts
import org.kde.kirigami as Kirigami
import org.kde.plasma.components as PlasmaComponents
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.plasma5support as P5Support
import org.kde.plasma.plasmoid
import "upower.js" as UPower

PlasmoidItem {
    id: root

    // [{name, kind, percent, state}], rebuilt from `upower --dump`.
    property var devices: []

    readonly property int refreshSeconds: 60
    readonly property int lowPercent: 30
    readonly property int criticalPercent: 15
    readonly property int iconSize: Kirigami.Units.iconSizes.smallMedium

    // UPower device kind -> icon. Anything else gets a plain battery.
    readonly property var kindIcons: ({
        "mouse": "input-mouse-symbolic",
        "keyboard": "input-keyboard-symbolic",
        "headset": "audio-headphones-symbolic",
        "headphones": "audio-headphones-symbolic",
        "audio-device": "audio-headphones-symbolic",
        "speakers": "audio-speakers-symbolic",
        "gaming-input": "input-gamepad-symbolic",
        "touchpad": "input-touchpad-symbolic",
        "tablet": "input-tablet-symbolic",
        "pen": "input-tablet-symbolic",
        "phone": "smartphone-symbolic"
    })

    // LC_ALL=C keeps the field names in English whatever the session locale;
    // the timeout stops a hung UPower daemon from stalling the cycle.
    readonly property string dumpCommand: "LC_ALL=C timeout 10 upower --dump"
    // `timeout` bounds the wait and reaps the monitor if Plasma exits. It
    // runs the pipeline in its own process group, so `kill 0` ends the
    // monitor the moment grep sees a match instead of at its next write.
    readonly property string waitCommand: "timeout " + refreshSeconds
        + " sh -c 'stdbuf -oL upower --monitor"
        + " | { grep -q -m1 -E \"device (added|removed)\"; kill 0; }'"
        + " >/dev/null 2>&1; " + dumpCommand

    preferredRepresentation: fullRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground

    toolTipMainText: "Device batteries"
    toolTipSubText: devices.length === 0
        ? "No wireless devices reporting a battery"
        : devices.map(d => d.name + ": " + d.percent + "%"
            + (d.state && d.state !== "unknown" ? " (" + d.state + ")" : "")).join("\n")

    P5Support.DataSource {
        id: runner
        engine: "executable"
        onNewData: (source, data) => {
            disconnectSource(source);
            // Text that is not a dump returns null: keep the last good values.
            const parsed = UPower.parse(data.stdout);
            if (parsed !== null)
                root.devices = parsed;
            nextCycle.start();
        }
    }

    // The pause keeps a broken command from turning into a busy loop.
    Timer {
        id: nextCycle
        interval: 500
        onTriggered: runner.connectSource(root.waitCommand)
    }

    Component.onCompleted: runner.connectSource(dumpCommand)

    fullRepresentation: RowLayout {
        spacing: Kirigami.Units.largeSpacing

        Layout.minimumWidth: implicitWidth
        Layout.maximumWidth: implicitWidth

        // Keeps the widget findable in panel edit mode when nothing is connected.
        Kirigami.Icon {
            visible: root.devices.length === 0
            source: "battery-missing-symbolic"
            opacity: 0.4
            Layout.preferredWidth: root.iconSize
            Layout.preferredHeight: root.iconSize
        }

        Repeater {
            model: root.devices

            RowLayout {
                id: entry
                required property var modelData
                readonly property bool charging: modelData.state === "charging"
                    || modelData.state === "pending-charge"
                readonly property color tint: charging ? Kirigami.Theme.textColor
                    : modelData.percent <= root.criticalPercent ? Kirigami.Theme.negativeTextColor
                    : modelData.percent <= root.lowPercent ? Kirigami.Theme.neutralTextColor
                    : Kirigami.Theme.textColor

                spacing: Kirigami.Units.smallSpacing

                Kirigami.Icon {
                    source: root.kindIcons[entry.modelData.kind] || "battery-full-symbolic"
                    color: entry.tint
                    isMask: true
                    Layout.preferredWidth: root.iconSize
                    Layout.preferredHeight: root.iconSize
                }

                PlasmaComponents.Label {
                    text: entry.modelData.percent + "%" + (entry.charging ? "+" : "")
                    color: entry.tint
                }
            }
        }
    }
}

// Run with: node --test
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// upower.js is a plain QML script with no exports, so load it into a sandbox.
const sandbox = vm.createContext({});
vm.runInContext(
    fs.readFileSync(path.join(__dirname, "../package/contents/ui/upower.js"), "utf8"),
    sandbox
);
const parse = text => JSON.parse(JSON.stringify(sandbox.parse(text)));

const device = lines => "Device: /org/freedesktop/UPower/devices/" + lines.join("\n") + "\n";
const DAEMON = "Daemon:\n  daemon-version:  1.91.5\n  on-battery:      no\n";

test("real-world dump: mouse and Bluetooth headset", () => {
    const dump = [
        device([
            "headset_dev_00_11_22_33_44_55",
            "  native-path:          /org/bluez/hci0/dev_00_11_22_33_44_55",
            "  model:                WF-1000XM6",
            "  serial:               00:11:22:33:44:55",
            "  power supply:         no",
            "  headset",
            "    warning-level:       none",
            "    percentage:          62%",
            "    icon-name:          'battery-missing-symbolic'",
        ]),
        device([
            "mouse_hidpp_battery_0",
            "  native-path:          hidpp_battery_0",
            "  model:                Logitech X2 SUPERSTRIKE",
            "  power supply:         no",
            "  mouse",
            "    present:             yes",
            "    rechargeable:        yes",
            "    state:               discharging",
            "    percentage:          31%",
            "  History (charge):",
            "    1763604000\t31.000\tdischarging",
            "  History (rate):",
            "    1763604000\t0.000\tdischarging",
        ]),
        device([
            "DisplayDevice",
            "  power supply:         no",
            "  unknown",
            "    present:             no",
            "    percentage:          0%",
        ]),
        DAEMON,
    ].join("\n");

    assert.deepEqual(parse(dump), [
        { name: "Logitech X2 SUPERSTRIKE", kind: "mouse", percent: 31, state: "discharging" },
        { name: "WF-1000XM6", kind: "headset", percent: 62, state: "" },
    ]);
});

test("text that is not a dump returns null", () => {
    assert.equal(parse(""), null);
    assert.equal(parse("Error: could not connect"), null);
    assert.equal(parse(DAEMON), null);
});

test("a dump with no peripherals returns an empty list", () => {
    const dump = device(["DisplayDevice", "  power supply:         no", "  unknown"]);
    assert.deepEqual(parse(dump), []);
});

test("the machine's own battery is skipped", () => {
    const dump = device([
        "battery_BAT0",
        "  model:                Laptop Cell",
        "  power supply:         yes",
        "  battery",
        "    present:             yes",
        "    percentage:          80%",
    ]);
    assert.deepEqual(parse(dump), []);
});

test("absent devices are skipped", () => {
    const dump = device([
        "gaming_input_x",
        "  model:                Pad",
        "  power supply:         no",
        "  gaming-input",
        "    present:             no",
        "    percentage:          0%",
    ]);
    assert.deepEqual(parse(dump), []);
});

test("devices that only report a coarse level are skipped", () => {
    const dump = device([
        "keyboard_x",
        "  model:                Coarse KB",
        "  power supply:         no",
        "  keyboard",
        "    percentage:          0% (should be ignored)",
        "    battery-level:       normal",
    ]);
    assert.deepEqual(parse(dump), []);
});

test("fractional percentages are rounded", () => {
    const dump = device([
        "keyboard_x",
        "  model:                KB",
        "  power supply:         no",
        "  keyboard",
        "    state:               charging",
        "    percentage:          64.5%",
    ]);
    assert.deepEqual(parse(dump), [
        { name: "KB", kind: "keyboard", percent: 65, state: "charging" },
    ]);
});

test("a device without a model is named after its kind", () => {
    const dump = device([
        "mouse_y",
        "  model:                ",
        "  power supply:         no",
        "  mouse",
        "    percentage:          100%",
    ]);
    assert.deepEqual(parse(dump), [
        { name: "mouse", kind: "mouse", percent: 100, state: "" },
    ]);
});

test("devices are sorted by name", () => {
    const entry = (id, model) => device([
        id,
        "  model:                " + model,
        "  power supply:         no",
        "  mouse",
        "    percentage:          50%",
    ]);
    const names = parse(entry("b", "Zeta") + "\n" + entry("a", "Alpha")).map(d => d.name);
    assert.deepEqual(names, ["Alpha", "Zeta"]);
});

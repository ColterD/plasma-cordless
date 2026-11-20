// Parsing for the text printed by `LC_ALL=C upower --dump`.
// Kept free of QML so tests/upower.test.js can run it under Node.

function field(block, key) {
    const m = block.match(new RegExp("^\\s*" + key + ":[ \\t]*(.*)$", "m"));
    return m ? m[1].trim() : "";
}

// Returns [{name, kind, percent, state}] sorted by name, or null when the
// text is not a upower dump.
function parse(text) {
    if (!text.includes("Device: "))
        return null;
    const found = [];
    for (const block of text.split(/\n(?=Device: )/)) {
        // Skip UPower's composite device and the machine's own battery,
        // UPS and AC adapter.
        if (block.includes("/DisplayDevice") || field(block, "power supply") !== "no")
            continue;
        // Devices that only report a coarse level print a placeholder
        // "0% (should be ignored)"; there is no real number to show.
        const raw = field(block, "percentage");
        const percent = Math.round(parseFloat(raw));
        if (isNaN(percent) || raw.includes("ignored") || field(block, "present") === "no")
            continue;
        const kind = (block.match(/^  ([a-z-]+)$/m) || [])[1] || "";
        found.push({
            name: field(block, "model") || kind,
            kind: kind,
            percent: percent,
            state: field(block, "state")
        });
    }
    return found.sort((a, b) => a.name.localeCompare(b.name));
}

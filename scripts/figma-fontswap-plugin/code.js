// ScanPark Font Swap — Figma Plugin API script
//
// Swaps Inter → Raleway and Roboto → Raleway across the whole file,
// preserving weight (Regular/Medium/SemiBold/Bold/ExtraBold) and size.
// Poppins and Cocogoose are left untouched.
//
// - Walks every page and every text node
// - Skips text inside instances (the main component is fixed instead,
//   so instances inherit — no override fights later)
// - Handles mixed-font text range by range
// - Idempotent: a second run changes nothing
//
// Run: Figma desktop → Plugins → Development → ScanPark Font Swap

const FROM_FAMILIES = ["Inter", "Roboto"];
const TO_FAMILY = "Raleway";

(async () => {
  // Resolve the exact Raleway style names available in this Figma environment
  async function loadFirst(styles) {
    for (const s of styles) {
      try {
        await figma.loadFontAsync({ family: TO_FAMILY, style: s });
        return s;
      } catch (e) {
        /* try next candidate */
      }
    }
    return null;
  }

  const targets = {
    Regular: await loadFirst(["Regular"]),
    Medium: await loadFirst(["Medium"]),
    SemiBold: await loadFirst(["SemiBold", "Semi Bold"]),
    Bold: await loadFirst(["Bold"]),
    ExtraBold: await loadFirst(["ExtraBold", "Extra Bold"]),
    Black: await loadFirst(["Black"]),
    Light: await loadFirst(["Light"]),
  };

  function targetStyleFor(styleName) {
    const isItalic = /italic/i.test(styleName);
    const base = styleName.replace(/\s*italic/i, "").replace(/\s+/g, "");
    let t = targets[base] || targets.Regular;
    if (!t) t = "Regular";
    return isItalic ? `${t} Italic` : t;
  }

  let swappedNodes = 0;
  let swappedRanges = 0;

  function swapNode(t) {
    const len = t.characters.length;
    let changed = false;
    let i = 0;
    while (i < len) {
      const f = t.getRangeFontName(i, i + 1);
      if (f !== figma.mixed && FROM_FAMILIES.includes(f.family)) {
        // extend the run while the source font stays identical
        let j = i + 1;
        while (j < len) {
          const g = t.getRangeFontName(j, j + 1);
          if (g !== figma.mixed && g.family === f.family && g.style === f.style) j++;
          else break;
        }
        try {
          t.setRangeFontName(i, j, { family: TO_FAMILY, style: targetStyleFor(f.style) });
          swappedRanges++;
          changed = true;
        } catch (e) {
          console.log(`Failed range on "${t.characters.slice(0, 30)}": ${e.message}`);
        }
        i = j;
      } else {
        i++;
      }
    }
    return changed;
  }

  function walk(node, inInstance) {
    const nowInInstance = inInstance || node.type === "INSTANCE";
    if (node.type === "TEXT" && !inInstance) {
      if (swapNode(node)) swappedNodes++;
    }
    if ("children" in node) {
      for (const c of node.children) walk(c, nowInInstance);
    }
  }

  walk(figma.root, false);

  figma.notify(
    swappedNodes > 0
      ? `Font swap done — ${swappedNodes} text nodes (${swappedRanges} ranges) → Raleway ✓`
      : "No Inter/Roboto text found — nothing to change."
  );
  console.log(`Swapped ${swappedNodes} nodes / ${swappedRanges} ranges`);
})();

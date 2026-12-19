import { useEffect } from "react";

// Turns every data table inside `root` into a "card per row" layout on phones.
//
// The visual change is pure CSS (see the MOBILE DESIGN LAYER in index.css, rules for `table.rt`).
// All this module does is copy each column header onto its cells as `data-label`, so a cell can
// render as "Label ........ value". Desktop is untouched: without the media query the
// attributes are inert.
//
// Cells are also tagged by role so the CSS can lay a row out as a proper record card:
//   rt-head    first cell, the card header (no label)
//   rt-check   a selection checkbox, pinned to the card corner
//   rt-actions a cell made only of buttons/links, rendered as the card footer
//
// Opt a table out with `data-no-cards` on the <table>.

function cleanLabel(node) {
  return (node?.textContent || "").replace(/\s+/g, " ").trim();
}

export function enhanceTable(table) {
  if (!table || table.hasAttribute("data-no-cards")) return;
  const headRow = table.tHead?.rows?.[table.tHead.rows.length - 1];
  if (!headRow) return;

  // Map every visual column index to its header text (header cells can span columns).
  const labels = [];
  Array.from(headRow.cells).forEach((th) => {
    const text = cleanLabel(th);
    for (let i = 0; i < (th.colSpan || 1); i += 1) labels.push(text);
  });

  table.classList.add("rt");
  const wrapper = table.parentElement;
  if (wrapper && /overflow-x-auto/.test(wrapper.className)) wrapper.classList.add("rt-scroll");

  Array.from(table.tBodies).forEach((body) => {
    Array.from(body.rows).forEach((row) => {
      const cells = Array.from(row.cells);
      const isFullWidth = cells.length === 1 && (cells[0].colSpan || 1) >= Math.max(labels.length, 2);
      if (isFullWidth) {
        cells[0].classList.add("rt-span"); // "No results" / full-width rows
        return;
      }

      // Pick the card header: the first cell, unless that one only holds a checkbox.
      let headIndex = 0;
      if (cells.length > 1 && isCheckboxCell(cells[0])) {
        cells[0].classList.add("rt-check");
        cells[0].removeAttribute("data-label");
        row.classList.add("rt-has-check");
        headIndex = 1;
      }

      let col = 0;
      cells.forEach((cell, index) => {
        const span = cell.colSpan || 1;
        const label = labels[col] || "";
        col += span;
        if (cell.classList.contains("rt-check")) return;

        if (index === headIndex) {
          cell.classList.add("rt-head");
          cell.removeAttribute("data-label");
          return;
        }
        if (isActionCell(cell)) {
          cell.classList.add("rt-actions");
          cell.removeAttribute("data-label");
          const count = cell.querySelectorAll("button, a").length;
          cell.classList.toggle("rt-many", count > 3);
          // Buttons are usually wrapped in a single flex <div>: that wrapper becomes the footer grid.
          const only = cell.children.length === 1 ? cell.firstElementChild : null;
          if (only && !/^(BUTTON|A)$/.test(only.tagName)) only.classList.add("rt-actions-inner");
          return;
        }
        if (label) {
          if (cell.getAttribute("data-label") !== label) cell.setAttribute("data-label", label);
        } else {
          cell.removeAttribute("data-label");
        }
      });
    });
  });
}

// A cell that is only a checkbox (row selection).
function isCheckboxCell(cell) {
  return Boolean(cell.querySelector('input[type="checkbox"]')) && !cleanLabel(cell);
}

// A cell whose visible content is nothing but buttons / links (row actions).
function isActionCell(cell) {
  // `data-rt-data` marks a data cell whose value happens to be a button (e.g. a status badge you can click).
  if (cell.hasAttribute("data-rt-data")) return false;
  const controls = Array.from(cell.querySelectorAll("button, a"));
  if (!controls.length) return false;
  const controlText = controls.map(cleanLabel).join("").replace(/\s+/g, "");
  const cellText = cleanLabel(cell).replace(/\s+/g, "");
  return controlText === cellText;
}

export function enhanceTables(root) {
  if (!root) return;
  root.querySelectorAll("table").forEach(enhanceTable);
}

// React hook: keeps tables inside the ref'd element enhanced as pages and data change.
export function useResponsiveTables(containerRef) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        enhanceTables(root);
      });
    };

    enhanceTables(root);
    // Only structural changes (rows rendered after data loads, route changes) matter;
    // attribute writes done above are not observed, so there is no feedback loop.
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [containerRef]);
}

# 03 — File tree (60-minute core)

**First slice:** recursively render files/folders using nested lists and native
buttons. Then add expansion and selection. The
[starter](FileExplorer.starter.tsx) is intentionally unfinished.

## Core

- Expand/collapse folders, indent by depth, use stable unique IDs.
- Select a file and show its name/details. Keep view state (expanded IDs and
  selected ID) separate from the tree data; copy Sets instead of mutating them.
- Add a file/folder using an inline input: Enter confirms, Escape cancels,
  trimmed empty names are rejected. State a duplicate-name policy.
- Delete nodes immutably; prevent root deletion. Deleting a subtree also clears
  selection/expanded IDs within it and returns focus to a surviving control.
- Implement the pure `updateNode` helper: return null for deletion, preserve
  the original tree, and leave missing IDs unchanged. Empty folders remain folders.
- Native buttons provide a keyboard-operable core. Add `aria-expanded` to folder
  toggles, but **do not claim an ARIA tree widget** until its focus model is built.

## Stretch

- Full tree/treeitem/group roles with roving focus: Up/Down traverse visible nodes,
  Right expands or moves to a child, Left collapses or moves to a parent, Enter selects.
- Lazy children: pending/error state per folder, dedupe expansion loads, retry errors,
  and ignore responses for deleted nodes or obsolete lifecycles. Collapse must not
  discard loaded children. Add a deterministic fixture only when attempting this.
- Rename, search with ancestor expansion, flattened rendering for virtualization.
  Drag/drop and multi-select are separate rounds.

## Complexity / final notes

A recursive update without an index may search **O(n)** nodes and copy the changed
path plus affected child arrays. Preserve references for unchanged branches.
Normalization provides average O(1) **lookup** by ID; it does **not** make all
immutable operations O(1). Spreading a flat object/map copies O(n) entries,
editing a child array costs O(k) siblings, deleting a subtree visits O(s) nodes,
and moves require parent/ancestor checks. Persistent structures change the trade-off;
explain the actual representation rather than promising constant-time updates.

- [ ] Deep add/delete leaves frozen input data unchanged.
- [ ] Missing IDs are a no-op, root is protected, IDs survive collapse/reopen.
- [ ] Deleting a selected file or ancestor clears stale selection and focus.
- [ ] Empty names reject; duplicate-name policy is demonstrated.
- [ ] Keyboard operation matches the semantics chosen; stretch roles are not cosmetic.
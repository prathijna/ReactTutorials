// Intentional TODO starter; begin with nested lists and native buttons.

import { useState } from 'react';

export type TreeNode = {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: TreeNode[];
};

export const initialTree: TreeNode = {
  id: 'root', name: 'src', type: 'folder', children: [
    {
      id: 'components', name: 'components', type: 'folder', children: [
        { id: 'button', name: 'Button.tsx', type: 'file' },
        { id: 'modal', name: 'Modal.tsx', type: 'file' },
      ],
    },
    { id: 'utils', name: 'utils', type: 'folder', children: [] },
    { id: 'index', name: 'index.ts', type: 'file' },
  ],
};

export function updateNode(
  node: TreeNode,
  id: string,
  updater: (node: TreeNode) => TreeNode | null,
): TreeNode | null {
  // TODO: Recurse immutably; null means deletion, and missing IDs change nothing.
  void node;
  void id;
  void updater;
  throw new Error('TODO: implement updateNode');
}

export default function FileExplorer() {
  const [tree] = useState(initialTree);
  // TODO: Add expansion and selection state, then a recursive node component.
  // TODO: Add immutable add/delete; prevent root deletion in the UI.
  return (
    <section aria-label="File explorer">
      <h1>{tree.name}</h1>
      <ul>{/* TODO: Render nodes with stable IDs and native buttons. */}</ul>
      <p>No file selected</p>
    </section>
  );
}

// Google Translate / Chrome auto-translate replace text nodes with <font> wrappers. When React
// later removes or inserts next to one of its original text nodes, the node is no longer a child
// of the parent React expects and the page crashes with
//   "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node."
// (facebook/react#11538). Overseas visitors translate this site, so instead of blocking translation
// we skip the DOM call when the node has been moved — React's tree stays consistent.
export function installTranslateGuard(): void {
  if (typeof Node !== "function" || !Node.prototype) return;
  const proto = Node.prototype as Node & { __translateGuard?: boolean };
  if (proto.__translateGuard) return;
  proto.__translateGuard = true;

  const removeChild = proto.removeChild;
  proto.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };

  const insertBefore = proto.insertBefore;
  proto.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) return newNode;
    return insertBefore.call(this, newNode, referenceNode) as T;
  };
}

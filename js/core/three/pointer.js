export function pointerNdc(event, el) {
  const node = el || event.currentTarget;
  const box = node.getBoundingClientRect();
  const width = box.width || 1;
  const height = box.height || 1;
  return {
    x: ((event.clientX - box.left) / width) * 2 - 1,
    y: 1 - ((event.clientY - box.top) / height) * 2,
  };
}

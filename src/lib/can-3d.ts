/** Whether this browser can show the 3D stage. Visitors who save data keep the picture. */
export function can3D(): boolean {
  const { saveData } = (navigator as { connection?: { saveData?: boolean } }).connection ?? {};
  return !saveData && Boolean(document.createElement('canvas').getContext('webgl2'));
}

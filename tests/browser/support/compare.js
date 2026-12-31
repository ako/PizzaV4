// Compares a picture of the app with the reference picture of the prototype.
const fs = require('fs');
const path = require('path');

/** The share of pixels (in %) that differ visibly, and a picture: prototype | app | differences in red. */
async function comparePictures(page, expected, actual) {
  return page.evaluate(async (sources) => {
    const load = (source) => new Promise((resolve) => { const image = new Image(); image.onload = () => resolve(image); image.src = 'data:image/png;base64,' + source; });
    const images = await Promise.all(sources.map(load));
    const width = Math.max(...images.map((i) => i.width)), height = Math.max(...images.map((i) => i.height));
    const board = document.createElement('canvas');
    board.width = width * 3; board.height = height;
    const context = board.getContext('2d', { willReadFrequently: true });
    images.forEach((image, index) => context.drawImage(image, index * width, 0));
    const [a, b] = images.map((_, index) => context.getImageData(index * width, 0, width, height).data);
    const marks = context.createImageData(width, height);
    const isClose = (x, i, y, j) => Math.abs(x[i] - y[j]) + Math.abs(x[i + 1] - y[j + 1]) + Math.abs(x[i + 2] - y[j + 2]) <= 60;
    // Smoothed edges of letters and lines can fall on the pixel next to it; that is not a visible difference.
    const isNearby = (x, i, y) => {
      for (const row of [-width, 0, width]) for (const step of [-1, 0, 1]) if (isClose(x, i, y, i + 4 * (row + step))) return true;
      return false;
    };
    let count = 0;
    for (let i = 0; i < a.length; i += 4) {
      marks.data[i + 3] = 255;
      if (!isClose(a, i, b, i) && !(isNearby(a, i, b) && isNearby(b, i, a))) { count += 1; marks.data[i] = 255; }
    }
    context.putImageData(marks, width * 2, 0);
    return { percent: 100 * count / (width * height), sizes: images.map((i) => `${i.width}x${i.height}`), picture: board.toDataURL('image/png').slice(22) };
  }, [expected, actual].map((buffer) => buffer.toString('base64')));
}

const readReference = (name, width) => fs.readFileSync(path.join(__dirname, '../reference', `${name}-${width}.png`));

module.exports = { comparePictures, readReference };

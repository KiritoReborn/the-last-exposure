import { drawExposure, hash, loadPhoto } from './photograph.js';

const canvas = document.querySelector('#archive-photo');
const exposure = { seed: hash('pier/drying-rack'), scene: 'pier', damaged: false };
drawExposure(canvas, exposure);
loadPhoto('prints').then((image) => {
  if (image) drawExposure(canvas, { ...exposure, image });
});

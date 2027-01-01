// 동작별 3D 모델(남자 m_, 여자 f_). 몸은 한 파일에 다섯 동작이 함께 들어 있고, 대표 그림은 models/<키>.jpg
self.VIDEOS = {};
self.MODELS = {};
for (const g of ['m', 'f']) {
  for (const id of ['pushup', 'squat', 'lunge', 'plank', 'crunch']) self.MODELS[`${g}_${id}`] = `models/${g}.bin`;
}

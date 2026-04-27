export function exportStageAsPng(stage: { toDataURL: (config: { pixelRatio: number }) => string }, roomCode: string) {
  const dataURL = stage.toDataURL({ pixelRatio: 2 });
  const link = document.createElement('a');
  link.download = `lanboard-${roomCode}-${new Date().getTime()}.png`;
  link.href = dataURL;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

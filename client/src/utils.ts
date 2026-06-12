export function parseImages(imagesStr: string): string[] {
  try {
    return JSON.parse(imagesStr);
  } catch {
    return [];
  }
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'Z');
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '更新于 刚刚';
  if (mins < 60) return `更新于 ${mins}分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `更新于 ${hours}小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `更新于 ${days}天前`;
  return `更新于 ${d.toLocaleDateString('zh-CN')}`;
}

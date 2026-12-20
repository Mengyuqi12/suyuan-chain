/**
 * 哈希缩略：保留首尾，中间省略
 */
export function shortHash(hash, head = 12, tail = 8) {
  if (!hash) {
    return '-';
  }
  if (hash.length <= head + tail + 4) {
    return hash;
  }
  return `${hash.slice(0, head)}...${hash.slice(-tail)}`;
}

/**
 * 字节数格式化为 B / KB / MB
 */
export function formatSize(bytes) {
  if (!bytes && bytes !== 0) {
    return '-';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * 时间戳 / ISO 字符串 → 本地时间文本
 */
export function formatTime(value) {
  if (!value) {
    return '-';
  }
  return new Date(value).toLocaleString('zh-CN', { hour12: false });
}

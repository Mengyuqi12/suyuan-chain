/**
 * 统一解析响应，失败时抛出带后端错误信息的异常
 */
async function parseResponse(response, url) {
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch (err) {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const message = data?.error || data?.message || `请求失败（状态码 ${response.status}）`;
    console.log(`[api] ${url} 异常: ${message}`);
    throw new Error(message);
  }

  return data;
}

export async function requestJson(url, options = {}) {
  const fetchOptions = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  };

  if (options.body !== undefined) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, fetchOptions);
  return parseResponse(response, url);
}

export async function uploadForm(url, formData) {
  const response = await fetch(url, { method: 'POST', body: formData });
  return parseResponse(response, url);
}

export async function checkHealth() {
  return requestJson('/api/health');
}

// Simple helper to call api.php with an action

export async function callApi(action, payload = null, method = "POST") {
  const url = `../api.php?action=${encodeURIComponent(action)}`;
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (payload && method !== "GET") {
    options.body = JSON.stringify(payload);
  }

  const res = await fetch(url, options);
  const text = await res.text();
  if (!res.ok) {
    throw new Error(text || "API error");
  }
  return text ? JSON.parse(text) : null;
}


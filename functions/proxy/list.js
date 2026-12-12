// بيجيب قائمة واحدة ثابتة بس، مش أي رابط يتبعتله
const LIST_URL = "https://security-list-lookup-2026.mmoawad995.chatgpt.site/api/data";

export async function onRequest() {
  const r = await fetch(LIST_URL, {
    cf: { cacheTtl: 0 },
    headers: { "user-agent": "Mozilla/5.0", "accept": "application/json" }
  });
  return new Response(r.body, {
    status: r.status,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}

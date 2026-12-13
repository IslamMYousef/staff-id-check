// الجهاز بيتفعّل مرة واحدة برابط فيه المفتاح، وبعدها الموقع بيفتح على طول
export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const secret = env.APP_PASS;

  if (secret && url.searchParams.get("key") === secret) {
    url.searchParams.delete("key");
    return new Response(null, {
      status: 302,
      headers: {
        "location": url.toString(),
        "set-cookie": `gate=${encodeURIComponent(secret)}; Path=/; Max-Age=34560000; Secure; HttpOnly; SameSite=Lax`,
        "cache-control": "no-store"
      }
    });
  }

  const cookies = (request.headers.get("cookie") || "").split(";").map(c => c.trim());
  if (secret && cookies.includes("gate=" + encodeURIComponent(secret))) return next();

  return new Response("الجهاز ده مش مفعّل. اطلب رابط التفعيل من مسؤول الأمن.", {
    status: 403,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });
}

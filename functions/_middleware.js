// قفل الموقع كله بكلمة سر. الكلمة بتتحط في Cloudflare باسم APP_PASS مش هنا
export async function onRequest({ request, env, next }) {
  const sent = request.headers.get("authorization") || "";
  if (env.APP_PASS && sent.startsWith("Basic ")) {
    const pass = atob(sent.slice(6)).split(":").slice(1).join(":");
    if (pass === env.APP_PASS) return next();
  }
  return new Response("Unauthorized", {
    status: 401,
    headers: { "www-authenticate": 'Basic realm="Security"', "cache-control": "no-store" }
  });
}

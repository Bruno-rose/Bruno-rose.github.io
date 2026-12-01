// Reading Club join requests: emails the visitor's address to Bruno.
// Nothing is stored; the inbox is the list.
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;
const reply = (status, text) => new Response(text, { status });

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return reply(405, "Method not allowed");
    if (request.headers.get("Origin") !== "https://brunorodriguez.dev") return reply(403, "Forbidden");

    const form = await request.formData().catch(() => null);
    // Honeypot: a field people never see. Bots that fill it get a fake OK
    if (form?.get("website")) return reply(200, "OK");
    const email = String(form?.get("email") ?? "").trim();
    if (email.length > 254 || !EMAIL.test(email)) return reply(400, "Invalid email");

    // ponytail: per-IP limit only; add Turnstile if bots get past it
    const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
    if (!(await env.LIMIT.limit({ key: ip })).success) return reply(429, "Too many requests");

    await env.EMAIL.send({
      to: env.JOIN_TO, // secret: a verified destination address
      // Email Sending is enabled on this subdomain only, so the apex keeps its mail setup
      from: "readingclub@club.brunorodriguez.dev",
      replyTo: email,
      subject: "Reading Club: join request",
      text: `${email} wants to join the Reading Club.`,
    });
    return reply(200, "OK");
  },
};

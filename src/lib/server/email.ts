/**
 * Sends email through Resend. Without RESEND_API_KEY nothing is sent and the site
 * works as normal. A failed email never blocks an order.
 */
const FROM = process.env.NOTIFY_FROM || "ecomifyUSA <support@ecomifyusa.com>";
const STAFF = process.env.NOTIFY_ADMIN_EMAIL || "support@ecomifyusa.com";

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

interface Mail { subject: string; lines: string[]; link?: { label: string; url: string } }

async function send(to: string, { subject, lines, link }: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0f172a;max-width:560px">${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}${link ? `<p><a href="${escapeHtml(link.url)}" style="background:#2563eb;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${escapeHtml(link.label)}</a></p>` : ""}<p style="color:#64748b;font-size:13px">ecomifyUSA, support@ecomifyusa.com</p></div>`;
  const text = [...lines, link ? `${link.label}: ${link.url}` : ""].filter(Boolean).join("\n\n");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("Email not sent:", response.status, await response.text());
  } catch (error) {
    console.error("Email not sent:", error);
  }
}

export const emailClient = (to: string | null, mail: Mail) => send(to || "", mail);
export const emailStaff = (mail: Mail) => send(STAFF, mail);

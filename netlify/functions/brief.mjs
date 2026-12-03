import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

export const config = { path: "/api/brief" };

const limits = {
  client: 100, email: 160, project: 100, purpose: 100, duration: 100,
  deadline: 10, outputs: 3, notes: 500, days: 10, locations: 3,
  venue: 110, setup: 40, goproDays: 3, crew: 3, meal: 55, mealsPerDay: 1
};

function error(message, status) {
  return new Response(message, { status, headers: {
    "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store"
  } });
}

export default async function submitBrief(request) {
  if (request.method !== "POST") return new Response(null, {status: 405, headers: {Allow: "POST"}});
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return error("Kirim brief melalui form Beast Studio.", 415);
  }
  const body = await request.text();
  if (body.length > 24000) return error("Brief terlalu panjang.", 413);
  const form = new URLSearchParams(body);
  if (form.get("website")) return error("Permintaan tidak dapat diproses.", 400);
  const brief = {};
  for (const [key, maximum] of Object.entries(limits)) {
    const value = (form.get(key) || "").trim();
    if (value.length > maximum) return error("Isian melebihi batas. Periksa kembali brief.", 400);
    if (value) brief[key] = value;
  }
  if (!brief.client || !brief.project || !brief.purpose || !brief.duration || !brief.days ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.email || "")) {
    return error("Lengkapi data proyek dan email yang bisa dihubungi.", 400);
  }
  const allowedGear = new Set(["Mirrorless", "Camcorder HD", "Cinema camera", "GoPro"]);
  brief.gear = [...new Set(form.getAll("gear"))].filter(item => allowedGear.has(item));
  const suppliedId = form.get("submission");
  const id = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(suppliedId || "") ? suppliedId : randomUUID();
  try {
    await getStore("brief-produksi").setJSON(id + ".json", {
      receivedAt: new Date().toISOString(), ...brief
    }, {onlyIfNew: true});
  } catch {
    return error("Brief belum tersimpan. Kembali dan coba kirim lagi.", 503);
  }
  return new Response(null, {status: 303, headers: {
    Location: "/terima-kasih.html?ref=" + id, "Cache-Control": "no-store"
  }});
}

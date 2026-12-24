import type { NextApiHandler, NextApiRequest, NextApiResponse } from "next";
import type { User } from "@supabase/supabase-js";
import { hasAdminSession } from "@/lib/salestaxAdminServer";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

/** An error whose message is safe to show to the person using the site. */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function apiHandler(methods: Record<string, NextApiHandler>): NextApiHandler {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const run = methods[req.method || ""];
    if (!run) {
      res.setHeader("Allow", Object.keys(methods).join(", "));
      return res.status(405).json({ error: "Method not allowed." });
    }
    try {
      return await run(req, res);
    } catch (error) {
      if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
      console.error(`${req.method} ${req.url?.split("?")[0]} failed:`, error);
      return res.status(500).json({ error: "Something went wrong on our side. Please try again or contact support." });
    }
  };
}

export async function requireUser(req: NextApiRequest): Promise<User> {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new ApiError(401, "Please sign in.");
  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data.user) throw new ApiError(401, "Your session has expired. Please sign in again.");
  return data.user;
}

export function requireAdmin(req: NextApiRequest) {
  if (!hasAdminSession(req)) throw new ApiError(401, "Admin sign in required.");
}

export type Actor = { admin: true; user: null } | { admin: false; user: User };

/** Customers send their session token. Staff requests carry the admin cookie instead. */
export async function requireActor(req: NextApiRequest): Promise<Actor> {
  if (req.headers.authorization) return { admin: false, user: await requireUser(req) };
  requireAdmin(req);
  return { admin: true, user: null };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function uuidParam(value: unknown) {
  if (typeof value !== "string" || !UUID.test(value)) throw new ApiError(404, "Not found.");
  return value;
}

/** Loads an order, and only returns it to its owner or to staff. */
export async function loadOrder(id: unknown, actor: Actor) {
  let query = supabaseAdmin().from("orders").select("*").eq("id", uuidParam(id));
  if (!actor.admin) query = query.eq("user_id", actor.user.id);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, "Order not found.");
  return data;
}

export function siteOrigin(req: NextApiRequest) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

export type { NextApiRequest, NextApiResponse };

import { randomBytes } from "crypto";
import { apiHandler, ApiError, requireUser, siteOrigin } from "@/lib/server/api";
import { emailStaff } from "@/lib/server/email";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";
import { getService, money, validateSelections } from "@/lib/catalog";
import { stateName } from "@/lib/formationStates";

const clean = (value: unknown, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export default apiHandler({
  // The price always comes from the catalogue here, never from the browser.
  POST: async (req, res) => {
    const user = await requireUser(req);
    const service = getService(req.body?.serviceId);
    if (!service) throw new ApiError(400, "Choose a service first.");
    const { values, error: invalid } = validateSelections(service, req.body?.details || {});
    if (invalid) throw new ApiError(400, invalid);
    const price = service.price(values);
    if (!price.quote && !(price.total > 0)) throw new ApiError(400, "We could not work out a price. Check your choices.");

    const name = clean(req.body?.fullName) || clean(user.user_metadata?.full_name);
    const phone = clean(req.body?.phone, 40);
    if (!name || !phone) throw new ApiError(400, "Enter your name and phone number.");

    const db = supabaseAdmin();
    const { error: profileError } = await db.from("profiles").upsert({ id: user.id, email: user.email, full_name: name, phone });
    if (profileError) throw profileError;

    const stateCode = typeof values.state === "string" ? values.state : service.id === "starter-bundle" ? "WY" : service.id === "delaware-franchise-tax" ? "DE" : null;
    const { data: order, error } = await db.from("orders").insert({
      user_id: user.id,
      order_number: `ORD-${randomBytes(4).toString("hex").toUpperCase()}`,
      service_id: service.id,
      service_type: service.name,
      business_name: String(values.companyName || name),
      state: stateCode ? stateName(stateCode) : "",
      state_code: stateCode,
      state_name: stateCode ? stateName(stateCode) : null,
      entity_type: typeof values.entity === "string" ? values.entity : null,
      details: values,
      line_items: price.lineItems,
      amount: price.total,
      status: "pending",
      payment_status: price.quote ? "quote" : "unpaid",
      customer_email: user.email,
      customer_name: name,
      customer_phone: phone,
      notes: clean(req.body?.notes, 2000) || null,
    }).select("id,order_number").single();
    if (error) throw error;

    await emailStaff({
      subject: `${price.quote ? "Quote needed" : "New order"}: ${order.order_number}, ${service.name}`,
      lines: [`${name} (${user.email}, ${phone}) ordered ${service.name}.`, price.quote ? "Set a price in the admin so the client can pay." : `Total: ${money(price.total)}, not paid yet.`],
      link: { label: "Open in admin", url: `${siteOrigin(req)}/admin/orders/${order.id}` },
    });
    return res.status(201).json({ id: order.id });
  },
});

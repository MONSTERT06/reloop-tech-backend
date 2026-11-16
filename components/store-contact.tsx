"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import type { StoreSettings } from "@/lib/admin-api";

export function StoreContact() {
  const [settings, setSettings] = useState<StoreSettings>();
  useEffect(() => { const controller = new AbortController(); apiRequest<StoreSettings>("/store/settings", { signal: controller.signal }).then(setSettings).catch(() => {}); return () => controller.abort(); }, []);
  if (!settings) return null;
  const phone=settings.support_phone||"1900 0000";
  return <section className="store-contact"><h2>Liên hệ {settings.store_name}</h2>{settings.support_email && <p>Email: <a href={`mailto:${settings.support_email}`}>{settings.support_email}</a></p>}<p>Điện thoại: <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a></p>{settings.drop_off_address && <p><strong>Điểm tiếp nhận thiết bị</strong><br />{settings.drop_off_address}</p>}{settings.packing_instructions && <p>{settings.packing_instructions}</p>}</section>;
}

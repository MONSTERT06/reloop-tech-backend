"use client";

import Link from "next/link";
import { CheckCircle2, Clock3, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { TradeIn } from "@/lib/trade-in-types";
import { ShopNotice } from "./shop-notice";

const labels: Record<string, string> = {
  WAITING_DELIVERY: "Đang chờ hãng giao lại máy",
  AWAITING_CONFIRMATION: "Chờ bạn kiểm tra và xác nhận",
  CONFIRMED: "Bạn đã xác nhận nhận đúng thiết bị",
  AUTO_CONFIRMED: "Hoàn trả đã tự động hoàn tất",
  DISPUTED: "Đang xử lý khiếu nại máy hoàn trả",
  DISPUTE_RESOLVED: "Khiếu nại máy hoàn trả đã được xử lý",
};

export function TradeInReturnReceipt({ requestId, shipment, changed }: {
  requestId: string;
  shipment: NonNullable<TradeIn["reverse_shipment"]>;
  changed: () => Promise<unknown>;
}) {
  const status = shipment.receipt_status || (shipment.status === "RETURNED" ? "AWAITING_CONFIRMATION" : "WAITING_DELIVERY");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");

  async function confirmReceipt() {
    if (!confirmed || pending) return;
    setPending(true); setError(null); setNotice("");
    try {
      await apiRequest(`/v1/trade-in/${requestId}/return-receipt/confirm`, { method: "POST", body: "{}" });
      setNotice("Đã ghi nhận bạn nhận đúng thiết bị và phụ kiện.");
      await changed();
    } catch (error) { setError(error); }
    finally { setPending(false); }
  }

  return <div className="trade-return-receipt">
    <div className="trade-return-receipt-heading"><div>
      <span>{status === "DISPUTED" ? <ShieldAlert size={18}/> : status === "AWAITING_CONFIRMATION" ? <Clock3 size={18}/> : <CheckCircle2 size={18}/>}</span>
      <strong>{labels[status] || status}</strong>
    </div></div>
    <ShopNotice error={error} returnTo={`/trade-in/requests/${requestId}`} />
    {notice && <p className="quote-notice" role="status">{notice}</p>}
    {status === "AWAITING_CONFIRMATION" && <>
      <p>GHN đã báo giao thành công. Hãy kiểm tra đúng máy, IMEI/serial, tình trạng và phụ kiện trước khi xác nhận.</p>
      {shipment.confirmation_due_at && <p className="trade-return-deadline">Nếu không có khiếu nại, hồ sơ tự hoàn tất sau {new Date(shipment.confirmation_due_at).toLocaleString("vi-VN")}.</p>}
      <label className="carrier-confirm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>Tôi đã kiểm tra và nhận đúng thiết bị cùng phụ kiện.</label>
      <div className="checkout-action-row"><button type="button" className="btn-primary" disabled={!confirmed || pending} onClick={confirmReceipt}>{pending ? "Đang xác nhận…" : "Xác nhận đã nhận lại máy"}</button><Link className="btn-secondary" href={`/support/cases/new?kind=C2B&request=${requestId}&reason=TRANSPORT_DAMAGE`}>Máy có vấn đề / Khiếu nại</Link></div>
    </>}
    {status === "WAITING_DELIVERY" && <p>ReLoop sẽ gửi mã vận đơn và cập nhật hành trình tại đây. Đơn chuyển hoàn không thu COD.</p>}
    {status === "CONFIRMED" && <p>Hồ sơ hoàn trả đã hoàn tất theo xác nhận của bạn.</p>}
    {status === "AUTO_CONFIRMED" && <p>Hãng đã giao thiết bị và hết thời hạn phản hồi mà không có khiếu nại mở.</p>}
    {status === "DISPUTED" && <p>Tự động hoàn tất đang tạm dừng. Tiếp tục gửi bằng chứng và theo dõi kết quả trong Trung tâm hỗ trợ.</p>}
    {status === "DISPUTE_RESOLVED" && <p>ReLoop đã có kết quả xử lý cho khiếu nại liên quan đến máy hoàn trả.</p>}
  </div>;
}

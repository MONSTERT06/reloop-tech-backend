"use client";
import { CarrierShipmentPanel } from "@/components/carrier-shipment";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, Clock, Mail, MapPin, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { apiRequest, getAccessToken, loginUrl } from "@/lib/api-client";
import { changeOrderPaymentMethod, CheckoutOptions, getCheckoutOptions, getOrder, money, Order, payOrder, PaymentDetails } from "@/lib/shop-api";
import { ShopNotice } from "@/components/shop-notice";
import { CustomerOrderCancellation } from "@/components/order-cancellation";

const statuses: Record<string, string> = { PENDING_PAYMENT: "Chờ thanh toán", CONFIRMED: "Đã đặt hàng · Thanh toán khi nhận", PAID: "Đã thanh toán", CANCELLED: "Đã hủy", EXPIRED: "Hết hạn thanh toán", REFUND_PENDING: "Chờ đối soát hoàn tiền", SHIPPED: "Đang giao hàng", DELIVERED: "Đã giao hàng", COMPLETED: "Hoàn tất" };
export default function OrderDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const id = rawId && rawId !== "undefined" && rawId !== "null" ? rawId : "";
  const [order, setOrder] = useState<Order>();
  const [options, setOptions] = useState<CheckoutOptions>();
  const [payment, setPayment] = useState<PaymentDetails>();
  const [qr, setQr] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [paymentError, setPaymentError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [paymentMethodOpen, setPaymentMethodOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  const loadingPayment = useRef(false);
  const refresh = useCallback(async () => {
    if (!id) return;
    try { setOrder(await getOrder(id)); setError(null); } catch (error) { setError(error); }
  }, [id]);
  useEffect(() => {
    if (!getAccessToken()) { router.replace(loginUrl(window.location.pathname + window.location.search)); return; }
    if (!id) { router.replace("/orders"); return; }
    let active = true;
    getOrder(id).then(value => { if (active) setOrder(value); }).catch(error => { if (active) setError(error); });
    getCheckoutOptions().then(value => { if (active) setOptions(value); }).catch(() => {});
    return () => { active = false; };
  }, [id, router]);
  useEffect(() => {
    if (!order || order.status !== "PENDING_PAYMENT") return;
    const timer = setInterval(() => { setNow(Date.now()); }, 1000);
    const poll = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 5000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); clearInterval(poll); window.removeEventListener("focus", refresh); };
  }, [order?.status, refresh]);
  const loadPayment = useCallback(async () => {
    if (loadingPayment.current) return;
    loadingPayment.current = true; setPaymentError(null);
    try {
      const value = await payOrder(id); setPayment(value);
      setQr(await QRCode.toDataURL(value.qr_code, { errorCorrectionLevel: "M", width: 320, margin: 4, color: { dark: "#18110e", light: "#ffffff" } }));
    } catch (error) { setPaymentError(error); }
    finally { loadingPayment.current = false; }
  }, [id]);
  useEffect(() => { if (order?.status === "PENDING_PAYMENT" && ["SANDBOX", "BANKING"].includes(order.payment_method || "")) loadPayment(); }, [order?.status, order?.payment_method, loadPayment]);
  const expires = payment?.expires_at || order?.payment_expires_at;
  const remaining = expires ? Math.max(0, Math.floor((new Date(expires).getTime() - now) / 1000)) : null;
  async function sandbox() {
    if (pending || !payment || remaining === 0) return;
    setPending(true); setPaymentError(null);
    try { await apiRequest(`/buyer/orders/${id}/sandbox-payment`, { method: "POST", body: JSON.stringify({ transaction_id: payment.transaction_id }) }); await refresh(); }
    catch (error) { setPaymentError(error); } finally { setPending(false); }
  }
  async function changeToCod() {
    if (pending || remaining === 0) return;
    setPending(true); setPaymentError(null); setPaymentNotice("");
    try {
      const value = await changeOrderPaymentMethod(id, "COD");
      setOrder(value); setPayment(undefined); setQr(""); setPaymentMethodOpen(false);
      setNotice("Đã đổi sang thanh toán khi nhận hàng. Đơn, giá và ưu đãi được giữ nguyên.");
    } catch (error) { setPaymentError(error); } finally { setPending(false); }
  }
  async function changeToBanking() {
    if (pending) return;
    setPending(true); setPaymentError(null); setPaymentNotice(""); setNotice("");
    try {
      const value = await changeOrderPaymentMethod(id, "BANKING");
      setOrder(value); setPayment(undefined); setQr(""); setPaymentMethodOpen(false); setNow(Date.now());
      setPaymentNotice("Đã đổi sang chuyển khoản VietQR. Đơn, giá và ưu đãi được giữ nguyên; hãy thanh toán bằng mã QR mới trong 10 phút.");
    } catch (error) { setPaymentError(error); } finally { setPending(false); }
  }
  async function copyPayment(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setPaymentNotice('Đã sao chép ' + label + '.'); }
    catch { setPaymentNotice('Chưa sao chép được. Bạn có thể chọn và sao chép thông tin trong bảng trên.'); }
  }
  async function retryEmail() {
    setPending(true); setError(null); setNotice("");
    try {
      const value = await apiRequest<Order>(`/buyer/orders/${id}/email`, { method: "POST" }); setOrder(value);
      setNotice(value.email_status === "FAILED" ? "Chưa gửi được email. Đơn hàng vẫn được giữ; bạn có thể theo dõi tại đây." : "Đã xử lý yêu cầu gửi thông báo. Kiểm tra hộp thư và mục spam.");
    } catch (error) { setError(error); } finally { setPending(false); }
  }
  async function confirmReceived() {
    if (pending) return;
    setPending(true); setError(null); setNotice("");
    try {
      const value = await apiRequest<Order>(`/buyer/orders/${id}/received`, { method: "POST", body: "{}" });
      setOrder(value); setNotice("Đã xác nhận bạn nhận được đơn hàng.");
    } catch (error) { setError(error); } finally { setPending(false); }
  }
  return <main className="checkout-page site-container">
    <Link href="/orders" className="checkout-back">← Đơn hàng của tôi</Link>
    <ShopNotice error={error} returnTo="/orders" />
    {!order && !error && <p role="status" className="py-12">Đang tải thông tin đơn hàng…</p>}
    {order && <><div className="checkout-heading"><div><p className="store-kicker">ĐƠN HÀNG RELOOP</p><h1>{statuses[order.status] || order.status}</h1><p className="break-all">Mã đơn: {order.order_id}</p></div>{order.status === "PAID" || order.status === "CONFIRMED" ? <CheckCircle2 size={36} /> : <Clock size={36} />}</div>
      <ol className="checkout-steps"><li className="done">1. Đã đặt hàng</li><li className={order.status === "PAID" ? "done" : "current"}>{order.payment_method === "COD" ? "2. Thu tiền khi giao" : "2. Thanh toán"}</li><li className={order.fulfillment?.status === "DELIVERED" ? "done" : ""}>3. Giao & nhận thiết bị</li></ol>
      <div className="checkout-layout"><div className="checkout-main">
        {order.status === "PENDING_PAYMENT" && <section className="checkout-panel payment-panel"><h2><ShieldCheck size={22} />{payment?.is_sandbox ? "Thanh toán QR thử nghiệm" : "Thanh toán đơn hàng"}</h2>
          {!order.payment_method ? <p>Đơn này được tạo ở phiên bản cũ, chưa có thông tin giao nhận. Vui lòng hủy đơn rồi đặt lại để nhập địa chỉ và chọn cách thanh toán.</p> : <>
            <ShopNotice error={paymentError} returnTo={`/orders/${id}`} />
            {remaining !== 0 && ["BANKING", "SANDBOX"].includes(order.payment_method) && <div className="checkout-review-address">
              <button type="button" className="checkout-text-button" disabled={pending} onClick={() => setPaymentMethodOpen(value => !value)}>{paymentMethodOpen ? "Đóng lựa chọn thanh toán" : "Đổi phương thức thanh toán"}</button>
              {paymentMethodOpen && <div className="mt-4"><strong>Thanh toán khi nhận hàng (COD)</strong><p>Giữ nguyên mã đơn, thiết bị, địa chỉ, voucher, số dư ví đã dùng và phí vận chuyển. Sau khi xác nhận, mã QR hiện tại không còn áp dụng cho đơn này.</p><div className="checkout-action-row"><button type="button" className="btn-primary" disabled={pending} onClick={changeToCod}>{pending ? "Đang đổi…" : "Xác nhận đổi sang COD"}</button><button type="button" className="btn-secondary" disabled={pending} onClick={() => setPaymentMethodOpen(false)}>Giữ chuyển khoản</button></div></div>}
            </div>}
            {remaining === 0 ? <div role="status"><strong>Đã hết thời gian thanh toán.</strong><p>Không chuyển tiền theo mã QR cũ. Hãy quay lại giỏ hàng để đặt lại nếu máy còn bán.</p><button className="btn-secondary mt-4" onClick={refresh}>Cập nhật đơn hàng</button></div> : payment && qr ? <>
              <div className="payment-instructions"><img className="payment-qr" src={qr} width={280} height={280} alt={payment.is_sandbox ? "QR mở trang đơn hàng thử nghiệm; không chuyển tiền thật" : "Mã VietQR chuyển khoản cho đơn hàng"} />
              <div><p className="payment-amount">{money(payment.amount)}</p>{payment.is_sandbox ? <><p className="payment-sandbox-label">CHẾ ĐỘ THỬ NGHIỆM · KHÔNG CHUYỂN TIỀN THẬT</p><p>QR mở lại trang đơn này. Dùng nút bên dưới để mô phỏng thanh toán thành công khi test đồ án.</p></> : <><p className="payment-sandbox-label">CHUYỂN KHOẢN THẬT · KIỂM TRA NGƯỜI NHẬN</p><p>Quét mã bằng ứng dụng ngân hàng và kiểm tra người thụ hưởng trước khi chuyển.</p><dl className="payment-bank"><div><dt>Ngân hàng</dt><dd>{payment.bank?.name || payment.bank?.bin}</dd></div><div><dt>Chủ tài khoản</dt><dd>{payment.bank?.account_name}</dd></div><div><dt>Số tài khoản</dt><dd>{payment.bank?.account}</dd></div><div><dt>Nội dung</dt><dd>{payment.transfer_reference}</dd></div></dl><p>{payment.automatic_confirmation ? "SePay tự xác nhận khi nhận đủ số tiền và đúng nội dung. Trang này tự kiểm tra trạng thái mỗi 5 giây; bạn không cần gửi ảnh chuyển khoản." : "Giữ nguyên số tiền và nội dung. ReLoop chỉ xác nhận sau khi đối soát nhận tiền."}</p></>}
              {remaining !== null && <p className="payment-countdown" role="timer">Còn {Math.floor(remaining / 60).toString().padStart(2, "0")}:{(remaining % 60).toString().padStart(2, "0")} để thanh toán</p>}</div></div>
              <div className="checkout-action-row">{payment.is_sandbox && <button className="btn-primary" disabled={pending} onClick={sandbox}>{pending ? "Đang xử lý…" : "Mô phỏng thanh toán thành công"}</button>}<button className="btn-secondary" onClick={refresh}><RefreshCw size={16} />Kiểm tra thanh toán</button>{!payment.is_sandbox && <><button className="btn-secondary" onClick={() => copyPayment(payment.bank?.account || "", "số tài khoản")}>Sao chép tài khoản</button><button className="btn-secondary" onClick={() => copyPayment(payment.transfer_reference, "nội dung chuyển khoản")}>Sao chép nội dung</button></>}<a href={qr} download={`reloop-qr-${id}.png`} className="checkout-text-button">Tải mã QR</a></div>{paymentNotice && <p role="status">{paymentNotice}</p>}
            </> : !paymentError ? <p role="status">Đang khởi tạo QR thanh toán…</p> : <button className="btn-secondary" onClick={loadPayment}>Thử tải lại QR</button>}
          </>}
        </section>}
        {order.payment_method === "COD" && order.status === "CONFIRMED" && <section className="checkout-panel"><h2><CheckCircle2 size={22} />Đã nhận đơn COD</h2><p>Bạn không cần chuyển khoản trước. ReLoop sẽ chuẩn bị đơn và cập nhật mã vận đơn sau khi bàn giao. Số tiền cần trả khi nhận hàng: <strong>{money(order.total_amount)}</strong>.</p>{options?.payment_methods.some(method => method.code === "BANKING") && <div className="checkout-review-address mt-4"><button type="button" className="checkout-text-button" disabled={pending} onClick={() => setPaymentMethodOpen(value => !value)}>{paymentMethodOpen ? "Đóng lựa chọn thanh toán" : "Đổi phương thức thanh toán"}</button>{paymentMethodOpen && <div className="mt-4"><strong>Chuyển khoản ngân hàng / VietQR</strong><p>Giữ nguyên mã đơn, thiết bị, địa chỉ, voucher, số dư ví đã dùng và phí vận chuyển. Sau khi xác nhận, hệ thống tạo mã QR mới có hiệu lực trong 10 phút.</p><div className="checkout-action-row"><button type="button" className="btn-primary" disabled={pending} onClick={changeToBanking}>{pending ? "Đang đổi…" : "Xác nhận đổi sang VietQR"}</button><button type="button" className="btn-secondary" disabled={pending} onClick={() => setPaymentMethodOpen(false)}>Giữ COD</button></div></div>}</div>}{notice && <p role="status" className="admin-success mt-4">{notice}</p>}<ShopNotice error={paymentError} returnTo={`/orders/${id}`} /></section>}
        {["PAID","COMPLETED"].includes(order.status) && <section className="checkout-panel"><h2><CheckCircle2 size={22} />Thanh toán đã được xác nhận</h2><p>ReLoop đã ghi nhận {money(order.total_amount)}. {order.fulfillment?.status === "DELIVERED" ? "Đơn đã giao tới khách hàng." : "Thông tin giao hàng sẽ được cập nhật sau khi bàn giao cho đơn vị vận chuyển."}</p>{order.payment_evidence && <div className="seller-payout-status"><strong>Minh chứng đối soát thanh toán</strong><p>{order.payment_evidence.provider} · {money(order.payment_evidence.amount)}</p><p>Mã tham chiếu: <code>{order.payment_evidence.reference}</code></p>{order.payment_evidence.confirmed_at && <p>Xác nhận lúc {new Date(order.payment_evidence.confirmed_at).toLocaleString("vi-VN")}</p>}</div>}</section>}
        {order.status === "EXPIRED" && <section className="checkout-panel"><h2>Đơn đã hết hạn giữ chỗ</h2><p>Thiết bị đã được mở bán lại. Không chuyển tiền theo QR của đơn này.</p><Link className="btn-primary mt-4" href="/shop">Chọn sản phẩm và đặt lại</Link></section>}
        <section className="checkout-panel"><h2><MapPin size={22} />Thông tin nhận hàng</h2>{order.shipping_address ? <div className="checkout-review-address"><strong>{order.shipping_address.name} · {order.shipping_address.phone}</strong><p>{order.shipping_address.address}, {order.shipping_address.ward}, {order.shipping_address.province}</p><p>Email: {order.contact_email}</p>{order.customer_note && <p>Ghi chú: {order.customer_note}</p>}</div> : <p>Đơn cũ chưa ghi nhận thông tin người nhận.</p>}</section>
        {order.shipping_method === "CARRIER" && <CarrierShipmentPanel orderId={id} />}<section className="checkout-panel"><h2><Truck size={22} />Giao nhận thiết bị</h2><p>{order.fulfillment?.status === "DELIVERED" ? "Đã giao hàng" : order.fulfillment?.status === "SHIPPED" ? "Đang giao hàng" : "Chưa bàn giao vận chuyển"}</p>{order.fulfillment?.tracking_code && <p><strong>{order.fulfillment.carrier}</strong> · Mã vận đơn: {order.fulfillment.tracking_code}</p>}<p className="checkout-help">{options?.shipping.find(method => method.code === order.shipping_method)?.name}</p></section>
        {(order.fulfillment?.status === "DELIVERED" || ["DELIVERED","COMPLETED"].includes(order.status)) && <section className="checkout-panel"><h2><CheckCircle2 size={22} />Bạn đã nhận hàng chưa?</h2>{order.return_policy?.buyer_received_at ? <p className="admin-success">Bạn đã xác nhận nhận hàng lúc {new Date(order.return_policy.buyer_received_at).toLocaleString("vi-VN")}.</p> : <p>Chọn đúng tình trạng thực tế: xác nhận đã nhận nếu kiện hàng đầy đủ, hoặc mở yêu cầu trả hàng nếu thiết bị có vấn đề.</p>}<div className="checkout-action-row">{order.return_policy?.can_confirm_received && <button type="button" className="btn-primary" disabled={pending} onClick={confirmReceived}>{pending ? "Đang xác nhận…" : "Đã nhận hàng"}</button>}{order.items.map(item=>{const found=order.return_policy?.cases?.find(c=>c.listing_id===item.listing_id);if(!found&&!order.return_policy?.can_return)return null;return <Link className="btn-secondary" key={item.listing_id} href={found?`/returns/${found.return_id}`:`/returns/new?order=${id}&listing=${item.listing_id}`}>{found?"Theo dõi trả hàng":"Trả hàng / Hoàn tiền"} · {item.product_name}</Link>;})}</div><p className="checkout-help">Thời hạn gửi yêu cầu trả hàng là {order.return_policy?.request_days || 15} ngày kể từ lúc hãng xác nhận giao thành công{order.return_policy?.request_until ? `, đến ${new Date(order.return_policy.request_until).toLocaleString("vi-VN")}` : ""}. Xác nhận đã nhận hàng không rút ngắn thời hạn này; quá hạn, hệ thống khóa yêu cầu trả hàng mới và chuyển sang hỗ trợ/bảo hành.</p>{notice && <p role="status">{notice}</p>}</section>}
        {order.contact_email && <section className="checkout-panel"><h2><Mail size={22} />Thông báo đơn hàng</h2><p>Email nhận: <strong className="break-all">{order.contact_email}</strong></p><p>{order.email_status === "FAILED" ? "Gửi email chưa thành công. Việc này không làm mất đơn hàng." : order.email_status === "SENT" ? "Thông báo đã chuyển tới dịch vụ gửi thư. Hãy kiểm tra cả mục spam." : order.email_status === "PREVIEW" ? "Email đang ở chế độ xem thử local." : "Thông báo đang chờ gửi."}</p>{options?.mail_preview_url && <p className="payment-sandbox-label">Môi trường thử nghiệm: email được nhận tại <a href={options.mail_preview_url} target="_blank" rel="noreferrer">hộp thư local ReLoop</a>, không gửi ra Gmail thật.</p>}{order.email_status === "FAILED" && <button className="btn-secondary mt-4" disabled={pending} onClick={retryEmail}>Thử gửi lại email</button>}{notice && <p role="status">{notice}</p>}</section>}
        {order.return_policy?.can_report_missing&&<section className="checkout-panel"><h2>Chưa nhận được hàng</h2><p>Vận đơn đang giao nhưng bạn chưa nhận được kiện. Hãy mở yêu cầu để ReLoop đối soát với đơn vị vận chuyển.</p><div className="checkout-action-row">{order.items.map(item=><Link className="btn-secondary" key={item.listing_id} href={`/returns/new?order=${id}&listing=${item.listing_id}`}>Báo chưa nhận · {item.product_name}</Link>)}</div></section>}
        <CustomerOrderCancellation orderId={id} mode={order.cancellation_mode} data={order.cancellation} changed={refresh} />
      </div><aside className="checkout-summary"><h2>Chi tiết thanh toán</h2><ul>{order.items.map(item => <li key={item.listing_id}><strong>{item.product_name}</strong><b>{money(item.unit_price ?? item.price_at_purchase)}</b></li>)}</ul><dl><div><dt>Tiền sản phẩm</dt><dd>{money(order.subtotal ?? Number(order.total_amount) - Number(order.shipping_fee || 0))}</dd></div><div><dt>Vận chuyển</dt><dd>{money(order.shipping_fee || 0)}</dd></div>{Number(order.shipping_discount||0)>0&&<div><dt>Voucher giao hàng</dt><dd>−{money(order.shipping_discount||0)}</dd></div>}{Number(order.wallet_applied||0)>0&&<div><dt>Đã dùng Ví ReLoop</dt><dd>−{money(order.wallet_applied||0)}</dd></div>}<div className="checkout-grand-total"><dt>Thanh toán ngoài ví</dt><dd>{money(order.total_amount)}</dd></div></dl><p className="checkout-help">Phương thức: {order.payment_method === "WALLET" ? "Đã thanh toán bằng Ví ReLoop" : order.payment_method === "COD" ? "Thanh toán khi nhận hàng" : order.payment_method === "BANKING" ? "Chuyển khoản ngân hàng" : order.payment_method === "SANDBOX" ? "QR thử nghiệm" : "Chưa chọn"}</p><Link className="btn-secondary mt-4" href="/orders">Xem tất cả đơn hàng</Link></aside></div>
    </>}
  </main>;
}

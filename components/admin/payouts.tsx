"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowRight, RefreshCw, Wallet } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { AdminPayout, dateTime, shortId, useAdminData } from "@/lib/admin-api";
import { money } from "@/lib/shop-api";
import { AdminFeedback, AdminHeading, AdminLoading, Drawer, EmptyState, StatusBadge } from "./ui";

type PayoutDetail = {
  payout: AdminPayout; beneficiary: { method: "BANK_TRANSFER" | "RELOOP_CREDIT"; bank_name?: string; bank_bin?: string; account_number?: string; account_name?: string } | null;
  can_prepare: boolean; can_reconcile: boolean; prepared_by_name?: string; preparation_token?: string;
  payout_method?: "BANK_TRANSFER" | "RELOOP_CREDIT"; transfer_reference: string; qr_code?: string; missing_details: boolean;
  events: { action: string; note: string; created_at: string }[];
};
const payoutLabels: Record<string,string> = { PENDING: "Chờ chuẩn bị chi trả", PROCESSING: "Đang xử lý chi trả", PAID_OUT: "Đã đối soát chi trả" };

export function AdminPayouts() {
  const [status, setStatus] = useState("PENDING"); const [search, setSearch] = useState("");
  const { data, error, loading, refresh } = useAdminData<AdminPayout[]>(`/admin/payouts${status ? `?status=${status}` : ""}`);
  const [selected, setSelected] = useState<AdminPayout>(); const [detail, setDetail] = useState<PayoutDetail>(); const [qr, setQr] = useState("");
  const [pending, setPending] = useState(false); const [actionError, setActionError] = useState<unknown>(null); const [success, setSuccess] = useState(""); const [copyNotice, setCopyNotice] = useState("");
  const requestFor = (payout: AdminPayout) => payout.acquisition?.valuation?.inspection?.trade_in_request;
  const shown = (data || []).filter(item => `${item.payout_id} ${requestFor(item)?.user?.full_name} ${requestFor(item)?.tracking_code} ${item.payment_reference || ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  useEffect(() => {
    let active = true; setQr("");
    if (detail?.qr_code) QRCode.toDataURL(detail.qr_code, { width: 320, margin: 4, errorCorrectionLevel: "M" }).then(value => { if (active) setQr(value); }).catch(error => { if (active) setActionError(error); });
    return () => { active = false; };
  }, [detail?.qr_code]);
  async function open(item: AdminPayout) {
    setSelected(item); setDetail(undefined); setActionError(null); setCopyNotice("");
    try { setDetail(await apiRequest<PayoutDetail>(`/admin/payouts/${item.payout_id}`)); } catch (error) { setActionError(error); }
  }
  async function action(event: FormEvent<HTMLFormElement>, operation: "prepare" | "reconcile" | "cancel-preparation") {
    event.preventDefault(); if (!detail || pending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true); setActionError(null);
    try {
      const payload = { ...values, amount: Number(detail.payout.amount), details_version: detail.payout.details_version, preparation_token: detail.preparation_token };
      if (operation === "reconcile") {
        await apiRequest(`/admin/payouts/${detail.payout.payout_id}/reconcile`, { method: "POST", body: JSON.stringify(payload) });
        setSelected(undefined); setDetail(undefined); setSuccess("Đã ghi nhận giá trị thu mua được chi trả và nhập kho thiết bị.");
      } else setDetail(await apiRequest<PayoutDetail>(`/admin/payouts/${detail.payout.payout_id}/${operation}`, { method: "POST", body: JSON.stringify(payload) }));
      refresh();
    } catch (error) { setActionError(error); } finally { setPending(false); }
  }
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopyNotice(`Đã sao chép ${label}.`); } catch { setCopyNotice("Chưa sao chép được. Bạn có thể chọn và sao chép thông tin bên trên."); }
  }
  return <main><AdminHeading title="Chi trả thu mua" description="Thực hiện đúng phương thức nhận theo báo giá người bán đã chấp nhận và đối soát trước khi nhập kho."><button className="btn-secondary" disabled={loading} onClick={refresh}><RefreshCw size={16} />Cập nhật</button></AdminHeading>
    <div className="admin-info-strip"><Wallet size={21} /><p>1. Kiểm tra phương thức người bán chọn → 2. Khóa khoản chi → 3. Chuyển khoản hoặc cộng Ví ReLoop → 4. Đối soát và nhập kho. Chuẩn bị khoản chi chưa có nghĩa đã hoàn tất.</p></div>
    <AdminFeedback error={error} success={success} /><section className="admin-panel"><div className="admin-filters"><label className="admin-inline-search">Tìm khoản chi<input aria-label="Tìm khoản chi" value={search} onChange={event => setSearch(event.target.value)} placeholder="Khách hàng, mã yêu cầu hoặc giao dịch" /></label><select aria-label="Lọc khoản chi" value={status} onChange={event => setStatus(event.target.value)}><option value="PENDING">Chờ chuẩn bị</option><option value="PROCESSING">Đang xử lý chi trả</option><option value="PAID_OUT">Đã chi trả</option><option value="">Tất cả khoản chi</option></select></div>
      {loading ? <AdminLoading /> : shown.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Khoản chi</th><th>Người bán / thiết bị</th><th>Số tiền</th><th>Trạng thái</th><th /></tr></thead><tbody>{shown.map(item => {
        const request = requestFor(item);
        return <tr key={item.payout_id}><td><strong>#{shortId(item.payout_id)}</strong><small>{dateTime(item.created_at)}</small></td><td>{request?.user?.full_name || "—"}<small>{request?.product_model?.model_name} · {request?.tracking_code}</small><small>{item.payout_summary || "Chưa chọn phương thức nhận"}</small></td><td className="admin-money">{money(item.amount)}</td><td><StatusBadge status={item.status} label={payoutLabels[item.status]} /><small>{item.payment_reference || (item.beneficiary_ready ? "Chưa đối soát chi trả" : "Cần người bán chọn phương thức nhận")}</small></td><td><button className="admin-text-link" onClick={() => open(item)}>Chi tiết & chi trả<ArrowRight size={14} /></button></td></tr>;
      })}</tbody></table></div> : !error && <EmptyState title="Chưa có khoản chi phù hợp">Khoản chi được tạo khi khách chấp nhận báo giá sau kiểm định.</EmptyState>}
      <div className="admin-pagination"><span>{shown.length} khoản chi</span><strong>Tổng giá trị: {money(shown.reduce((sum, item) => sum + Number(item.amount), 0))}</strong></div></section>
    {selected && <Drawer title={`Chi trả thu mua #${shortId(selected.payout_id)}`} close={() => { if (!pending) { setSelected(undefined); setDetail(undefined); } }}><AdminFeedback error={actionError} />
      {!detail && !actionError && <AdminLoading />}
      {detail && <><dl className="admin-facts"><div><dt>Người bán</dt><dd>{requestFor(detail.payout)?.user?.full_name}</dd></div><div><dt>Email</dt><dd>{requestFor(detail.payout)?.user?.email}</dd></div><div><dt>Thiết bị</dt><dd>{requestFor(detail.payout)?.product_model?.model_name}</dd></div><div><dt>Yêu cầu thu mua</dt><dd>{requestFor(detail.payout)?.tracking_code}</dd></div><div><dt>Số tiền đã chốt</dt><dd className="admin-money">{money(detail.payout.amount)}</dd></div></dl>
        {detail.beneficiary ? (detail.payout_method === "RELOOP_CREDIT" ? <section className="payout-recipient"><h3>Người bán chọn tín dụng Ví ReLoop</h3><p>Toàn bộ {money(detail.payout.amount)} sẽ được cộng vào Ví ReLoop của đúng tài khoản người bán. Không tạo VietQR và không chuyển tiền ngân hàng.</p></section> : <section className="payout-recipient"><h3>Tài khoản người bán xác nhận</h3><dl className="admin-facts"><div><dt>Ngân hàng</dt><dd>{detail.beneficiary.bank_name}</dd></div><div><dt>Số tài khoản</dt><dd>{detail.beneficiary.account_number}</dd></div><div><dt>Chủ tài khoản</dt><dd>{detail.beneficiary.account_name}</dd></div></dl><p>Kiểm tra tên người thụ hưởng do ngân hàng hiển thị trước khi chuyển. Tên bên trên do người bán cung cấp.</p></section>) : <p className="admin-warning mt-5">Chưa có phương thức nhận. Người bán cần mở hồ sơ thu mua và chọn chuyển khoản hoặc tín dụng Ví ReLoop.</p>}
        {detail.can_prepare && <form className="admin-form mt-5" onSubmit={event => action(event,"prepare")}><h3>Bắt đầu chi trả</h3><label className="admin-checkbox-label"><input type="checkbox" name="confirmed" value="1" required /><span>Tôi đã kiểm tra báo giá và phương thức người bán lựa chọn. Khóa khoản chi trước khi tiếp tục.</span></label><button className="btn-primary" disabled={pending}>{pending ? "Đang khóa khoản chi…" : detail.payout_method === "RELOOP_CREDIT" ? "Khóa lựa chọn & chuẩn bị cộng ví" : "Khóa người nhận & tạo VietQR"}</button></form>}
        {detail.payout.status === "PROCESSING" && !detail.can_reconcile && <p className="admin-warning mt-5">Khoản chi đang do {detail.prepared_by_name || "nhân viên khác"} xử lý. Không chuyển tiền thêm. Người đang xử lý sẽ đối soát hoặc mở lại nếu xác nhận chưa chuyển.</p>}
        {detail.can_reconcile && <>{detail.payout_method === "BANK_TRANSFER" ? <section className="payout-qr-panel"><h3>Chuyển tiền cho người bán</h3>{qr ? <img src={qr} width={280} height={280} alt="VietQR chi trả vào tài khoản người bán theo báo giá đã chấp nhận" /> : <p role="status">Đang tạo QR…</p>}<strong>{money(detail.payout.amount)}</strong><p>Nội dung: <code>{detail.transfer_reference}</code></p><p>Quét QR bằng app ngân hàng của cửa hàng, kiểm tra người nhận rồi xác nhận chuyển khoản thật.</p><div className="checkout-action-row"><button type="button" className="btn-secondary" onClick={() => copy(detail.beneficiary?.account_number || "", "số tài khoản")}>Sao chép tài khoản</button><button type="button" className="btn-secondary" onClick={() => copy(detail.transfer_reference,"nội dung chuyển khoản")}>Sao chép nội dung</button>{qr && <a href={qr} className="btn-secondary" download={`reloop-chi-tra-${detail.payout.payout_id}.png`}>Tải QR</a>}</div>{copyNotice && <p role="status">{copyNotice}</p>}</section> : <section className="payout-qr-panel payout-credit-panel"><h3>Cộng tín dụng cho người bán</h3><strong>{money(detail.payout.amount)}</strong><p>Hệ thống sẽ cộng số dư một lần vào Ví ReLoop của người bán và lưu mã đối soát nội bộ. Không có giao dịch ngân hàng.</p></section>}
          <form className="admin-form mt-5" onSubmit={event => action(event,"reconcile")}><h3>{detail.payout_method === "RELOOP_CREDIT" ? "Xác nhận cộng tín dụng" : "Ghi nhận chuyển khoản thành công"}</h3>{detail.payout_method === "BANK_TRANSFER" && <label>Mã giao dịch ngân hàng<input name="payment_reference" required minLength={3} maxLength={255} autoComplete="off" /></label>}<label>Serial thực tế của thiết bị<input name="serial_number" required maxLength={100} /></label><label>IMEI (nếu có)<input name="imei" maxLength={100} /></label>{detail.payout_method === "BANK_TRANSFER" ? <><label className="admin-checkbox-label"><input type="checkbox" name="recipient_confirmed" value="1" required /><span>Tên người nhận trên ngân hàng khớp với thông tin người bán xác nhận.</span></label><label className="admin-checkbox-label"><input type="checkbox" name="transfer_confirmed" value="1" required /><span>Ngân hàng đã báo chuyển thành công đúng {money(detail.payout.amount)}; tôi đã kiểm tra mã giao dịch.</span></label></> : <label className="admin-checkbox-label"><input type="checkbox" name="credit_confirmed" value="1" required /><span>Cộng đúng {money(detail.payout.amount)} vào Ví ReLoop của người bán; khoản này không được chuyển qua ngân hàng.</span></label>}<button className="btn-primary" disabled={pending}>{pending ? "Đang ghi nhận…" : detail.payout_method === "RELOOP_CREDIT" ? "Cộng Ví ReLoop & nhập kho" : "Ghi nhận chi trả & nhập kho"}</button></form>
          <details className="payout-cancel-prepare"><summary>Chưa chi trả và cần mở lại thông tin</summary><form className="admin-form mt-4" onSubmit={event => action(event,"cancel-preparation")}><p>Chỉ mở lại khi chắc chắn ngân hàng chưa trừ tiền hoặc Ví ReLoop chưa được cộng. Nếu trạng thái chưa rõ, giữ nguyên khoản chi và đối soát trước.</p><label>Lý do mở lại<textarea name="note" minLength={10} maxLength={700} required /></label><label className="admin-checkbox-label"><input name="confirmed_no_transfer" type="checkbox" value="1" required /><span>Tôi xác nhận khoản chi này chưa được chuyển khoản và chưa được cộng vào Ví ReLoop.</span></label><button className="btn-secondary" disabled={pending}>Mở lại khoản chi chưa hoàn tất</button></form></details>
        </>}
        {detail.payout.status === "PAID_OUT" && <><p className="admin-success mt-5">Đã đối soát {detail.payout.payment_reference} · {dateTime(detail.payout.paid_at)}</p><Link className="btn-secondary" href="/admin/inventory">Xem thiết bị trong kho<ArrowRight size={15} /></Link></>}
        {detail.events.length > 0 && <details className="mt-5"><summary>Lịch sử xử lý khoản chi</summary><ol className="seller-payout-events">{detail.events.map((event,index) => <li key={index}><p>{event.note}</p><small>{dateTime(event.created_at)}</small></li>)}</ol></details>}
      </>}
    </Drawer>}
  </main>;
}

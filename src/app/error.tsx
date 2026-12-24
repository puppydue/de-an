"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="mx-auto max-w-md px-4 py-16 text-center"><h1>Trang này đang gặp lỗi</h1><p className="my-4">Dữ liệu đã lưu không bị mất. Bạn thử mở lại nhé.</p><button className="nut" onClick={reset}>Mở lại</button></main>; }

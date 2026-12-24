/** Chạy một lần khi web khởi động: mở cơ sở dữ liệu, in mã thiết lập, bật các việc tự động. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.DATA_MODE !== "that") return;
  const { start } = await import("./khoi-dong");
  await start();
}

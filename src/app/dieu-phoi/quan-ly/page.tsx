import { redirect } from "next/navigation";
/** Mục "Quản lý" cũ nay nằm thẳng trong menu; giữ đường dẫn để dấu trang cũ còn mở được. */
export default function Page() { redirect("/dieu-phoi/quan-ly/htx"); }

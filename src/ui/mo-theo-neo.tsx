"use client";
import { useEffect } from "react";
/** Vào trang bằng đường dẫn có dấu # thì mở sẵn đúng mục đó. */
export function MoTheoNeo() { useEffect(() => { const mo = () => { const e = document.getElementById(location.hash.slice(1)); if (e instanceof HTMLDetailsElement) { e.open = true; e.scrollIntoView(); } }; mo(); addEventListener("hashchange", mo); return () => removeEventListener("hashchange", mo); }, []); return null; }

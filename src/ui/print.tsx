"use client";
export const PrintButton = ({ label = "In tem" }: { label?: string }) => <button type="button" className="nut" onClick={() => window.print()}>{label}</button>;

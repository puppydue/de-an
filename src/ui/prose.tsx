import type { ReactNode } from "react";
import { Site } from "./site";
export const Prose = ({ title, note, parts }: { title: string; note: string; parts: [string, ReactNode][] }) => <Site><div className="mx-auto max-w-3xl px-4 py-10 lg:py-14"><h1>{title}</h1><p className="mt-2 mb-8 text-lg text-mo">{note}</p><div className="grid gap-8">{parts.map(([h, b]) => <section key={h}><h2 className="mb-2">{h}</h2><div className="grid gap-2">{b}</div></section>)}</div></div></Site>;

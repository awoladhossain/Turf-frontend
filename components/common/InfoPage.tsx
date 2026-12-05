import Link from 'next/link';

export default function InfoPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#050811] px-4 py-16 text-white">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="text-xs font-black uppercase tracking-widest text-emerald-400">
          TurfBook
        </Link>
        <h1 className="text-3xl font-black">{title}</h1>
        <div className="space-y-4 text-sm leading-7 text-slate-300">{children}</div>
      </div>
    </main>
  );
}

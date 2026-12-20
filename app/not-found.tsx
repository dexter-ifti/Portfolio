import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[640px] px-5 py-16">
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-4 text-gray-400">The page may have moved or the address may be incorrect.</p>
      <div className="mt-6 flex flex-wrap gap-5 text-sm">
        <Link href="/" className="control-target inline-flex items-center underline underline-offset-4">Portfolio homepage</Link>
        <Link href="/project" className="control-target inline-flex items-center underline underline-offset-4">Browse projects</Link>
      </div>
    </main>
  );
}

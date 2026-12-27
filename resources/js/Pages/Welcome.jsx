import { Head } from '@inertiajs/react';

export default function Welcome({ appName }) {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-slate-900">
            <Head title="Home" />
            <h1 className="text-3xl font-bold">{appName}</h1>
            <p className="mt-2 text-slate-600">
                Laravel 13 + Inertia.js + React + Tailwind v4 sudah jalan!
            </p>
        </main>);
}
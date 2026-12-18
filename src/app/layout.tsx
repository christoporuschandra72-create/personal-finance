import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import './globals.css';
import { FinanceProvider } from '@/context/FinanceContext';
import type { SupabaseRuntimeConfig } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BlueFlow — Personal Finance Tracker',
  description:
    'Aplikasi pengelola keuangan pribadi modern dengan desain Blue Liquid Glass, dukungan Bank, E-Wallet, Cash, Investasi, dan Anggaran Bulanan.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'BlueFlow',
  },
  icons: {
    icon: '/icons/icon.svg',
    apple: '/icons/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#3B82F6',
};

function resolveServerSupabaseConfig(): SupabaseRuntimeConfig {
  const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    (projectRef ? `https://${projectRef}.supabase.co` : '');

  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    '';

  return { url, anonKey };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabaseConfig = resolveServerSupabaseConfig();

  return (
    <html lang="id" className={dmSans.variable}>
      <body className="liquid-mesh-bg relative min-h-screen overflow-x-hidden text-slate-900 antialiased selection:bg-blue-500/20 selection:text-blue-900">
        {/* Ambient Liquid Blobs for Glass Refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="liquid-orb-slow absolute -left-20 -top-16 h-80 w-80 rounded-full bg-sky-400/35 blur-3xl" />
          <div className="absolute right-[-6%] top-[8%] h-96 w-96 rounded-full bg-indigo-400/30 blur-3xl" />
          <div className="liquid-orb-slow absolute left-[18%] top-[44%] h-72 w-72 rounded-full bg-blue-400/28 blur-3xl" />
          <div className="absolute bottom-[-8%] right-[12%] h-80 w-80 rounded-full bg-cyan-300/35 blur-3xl" />
        </div>

        <FinanceProvider initialSupabaseConfig={supabaseConfig}>{children}</FinanceProvider>
      </body>
    </html>
  );
}

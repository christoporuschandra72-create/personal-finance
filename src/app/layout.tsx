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

function cleanEnv(val?: string): string {
  return val ? val.trim().replace(/^["']|["']$/g, '') : '';
}

function findEnvValue(
  entries: [string, string | undefined][],
  exactNames: string[],
  predicate: (upperKey: string, value: string) => boolean
): string {
  const byKey = new Map(entries);
  for (const name of exactNames) {
    const val = cleanEnv(byKey.get(name));
    if (val) return val;
  }
  for (const [key, raw] of entries) {
    const val = cleanEnv(raw);
    if (!val) continue;
    if (predicate(key.toUpperCase(), val)) return val;
  }
  return '';
}

function resolveServerSupabaseConfig(): SupabaseRuntimeConfig {
  const entries = Object.entries(process.env);

  let url = findEnvValue(
    entries,
    ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL'],
    (k, v) => k.includes('SUPABASE') && k.endsWith('_URL') && v.startsWith('http')
  );

  if (!url) {
    const projectRef = findEnvValue(
      entries,
      ['SUPABASE_PROJECT_REF'],
      (k) => k.includes('SUPABASE') && k.endsWith('PROJECT_REF')
    );
    if (projectRef) {
      url = `https://${projectRef}.supabase.co`;
    }
  }

  const anonKey = findEnvValue(
    entries,
    [
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      'SUPABASE_ANON_KEY',
      'SUPABASE_PUBLISHABLE_KEY',
    ],
    (k) =>
      k.includes('SUPABASE') &&
      (k.endsWith('_ANON_KEY') || k.endsWith('_PUBLISHABLE_KEY'))
  );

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

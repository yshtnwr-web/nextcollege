import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'CollegeAI — Find Colleges You Actually Have a Chance In',
  description: 'AI-powered college recommendations based on your 12th board marks, cutoff trends, and preferences. Dream, Safe, and Backup colleges — instantly.',
  keywords: 'college admission, JEE, NEET, CUET, cutoff, B.Tech, MBBS, college finder India',
  openGraph: {
    title: 'CollegeAI — Your 12th Result Is Out. Now Find the Right College.',
    description: 'Personalized college recommendations powered by AI and 3 years of cutoff data.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/dist/tabler-icons.min.css"
        />
      </head>
      <body className="bg-[#060714] text-white font-sans antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#12142E',
              color: '#F0F0FF',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '10px',
              fontSize: '13px',
            },
          }}
        />
      </body>
    </html>
  );
}

'use client';

import React from 'react';
import { ArrowLeftRight, Home, PieChart, Plus, User } from 'lucide-react';

export type NavTab = 'home' | 'transactions' | 'budget' | 'profile';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onPressAdd: () => void;
}

export function BottomNav({ activeTab, onSelectTab, onPressAdd }: BottomNavProps) {
  const leftItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    { id: 'transactions', label: 'Transactions', icon: <ArrowLeftRight className="h-5 w-5" /> },
  ];

  const rightItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'budget', label: 'Budget', icon: <PieChart className="h-5 w-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
  ];

  const renderItem = (item: { id: NavTab; label: string; icon: React.ReactNode }) => {
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition ${
          active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`flex h-7 w-10 items-center justify-center rounded-xl transition ${
            active ? 'bg-blue-500/12 text-blue-600' : ''
          }`}
        >
          {item.icon}
        </div>
        <span className={`text-[11px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Navigasi Utama"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="glass-nav pointer-events-auto relative flex w-full max-w-md items-center justify-between rounded-[28px] px-2 py-2">
        {leftItems.map(renderItem)}

        {/* Floating Center + Button */}
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={onPressAdd}
            aria-label="Catat Transaksi Baru"
            className="glass-fab -mt-7 flex h-14 w-14 items-center justify-center rounded-full text-white transition hover:scale-105 hover:brightness-105 active:scale-95"
          >
            <Plus className="h-7 w-7 stroke-[2.5]" />
          </button>
        </div>

        {rightItems.map(renderItem)}
      </div>
    </nav>
  );
}

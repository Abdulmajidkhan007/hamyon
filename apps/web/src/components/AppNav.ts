import { ChartPie, LayoutDashboard, ListOrdered, Settings, Tags, Target, Wallet } from 'lucide-vue-next';
import type { Component } from 'vue';

export interface NavItem {
  name: string;
  label: string;
  icon: Component;
  /** Mobil pastki panelda ko'rinadi. */
  primary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { name: 'dashboard', label: 'nav.dashboard', icon: LayoutDashboard, primary: true },
  { name: 'transactions', label: 'nav.transactions', icon: ListOrdered, primary: true },
  { name: 'accounts', label: 'nav.accounts', icon: Wallet, primary: true },
  { name: 'budgets', label: 'nav.budgets', icon: Target },
  { name: 'analytics', label: 'nav.analytics', icon: ChartPie, primary: true },
  { name: 'categories', label: 'nav.categories', icon: Tags },
  { name: 'settings', label: 'nav.settings', icon: Settings },
];

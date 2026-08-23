import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';

// --- Types mapping to our backend engines ---
interface FluidMoneyData {
  totalAssets: number;
  totalLiabilities: number;
  reservedForGoals: number;
  upcomingExpenses: number;
  fluidMoney: number;
}

interface DashboardSummary {
  summary: {
    income: number;
    expenses: number;
    surplus: number;
    savingsRate: number;
  };
  categorySpending: Array<{ name: string; value: number; percentage: number }>;
}

export function useFluidMoney() {
  return useQuery({
    queryKey: ['dashboard', 'fluid-money'],
    queryFn: async (): Promise<{ data: FluidMoneyData }> => {
      return api.get('/dashboard/fluid-money');
    },
  });
}

export function useDashboardSummary(month?: string, year?: string) {
  return useQuery({
    queryKey: ['dashboard', 'summary', month, year],
    queryFn: async (): Promise<{ data: DashboardSummary }> => {
      const params = new URLSearchParams();
      if (month) params.append('month', month);
      if (year) params.append('year', year);
      return api.get(`/analytics/summary?${params.toString()}`);
    },
  });
}

export function useForecast(days: number = 90) {
  return useQuery({
    queryKey: ['dashboard', 'forecast', days],
    queryFn: async () => {
      return api.get(`/dashboard/forecast?days=${days}`);
    },
  });
}

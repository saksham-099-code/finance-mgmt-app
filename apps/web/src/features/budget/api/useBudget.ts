import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';

export function useBudget(month: number, year: number) {
  return useQuery({
    queryKey: ['budget', month, year],
    queryFn: async () => {
      return api.get(`/budget?month=${month}&year=${year}`);
    },
  });
}

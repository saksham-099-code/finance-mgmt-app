import { CalendarDays, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { formatINR } from '../../lib/utils';
import { useForecast } from './api/useDashboard';

export default function ForecastWidget() {
  const { data, isLoading, isError } = useForecast(90);
  const points: any[] = data?.data ?? [];

  const chartData = points.map((p) => ({
    date: format(new Date(p.date), 'MMM dd'),
    closingBalance: Number(p.closingBalance),
  }));

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <CalendarDays className="text-blue-600" size={20} />
            90-Day Cash Flow Forecast
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Projected fluid balance based on expected income, recurring expenses, and goal purchases.
          </p>
        </div>
      </div>

      {isLoading && <div className="text-sm text-slate-500 h-80 flex items-center justify-center">Loading forecast...</div>}
      {isError && (
        <div className="text-sm text-red-500 h-80 flex items-center justify-center">
          Failed to load forecast data.
        </div>
      )}

      {!isLoading && !isError && (
        <div className="h-80 w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                dy={10}
                minTickGap={30}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickFormatter={(val) => `₹${val / 1000}k`}
                dx={-10}
              />
              <Tooltip formatter={(value: number) => formatINR(value)} />
              <Area
                type="monotone"
                dataKey="closingBalance"
                stroke="#3b82f6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorForecast)"
                activeDot={{ r: 6, strokeWidth: 0, fill: '#3b82f6' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-blue-600 bg-blue-50 px-3 py-1.5 rounded-md w-fit mx-auto">
        <TrendingUp size={14} />
        Includes scheduled recurring transactions and planned goal purchases
      </div>
    </div>
  );
}

import { Wallet, Lock, Waves, TrendingUp, ArrowUpRight, ArrowDownRight, Target } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { formatINR } from '../lib/utils';
import { useFluidMoney, useDashboardSummary } from '../features/dashboard/api/useDashboard';
import ForecastWidget from '../features/dashboard/ForecastWidget';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#94a3b8'];

export default function DashboardPage() {
  const { data: fluidMoneyRes, isLoading: fluidLoading } = useFluidMoney();
  const { data: summaryRes, isLoading: summaryLoading } = useDashboardSummary();

  const fluidMoneyData = fluidMoneyRes?.data ?? {
    totalAssets: 0,
    totalLiabilities: 0,
    reservedForGoals: 0,
    upcomingExpenses: 0,
    fluidMoney: 0,
  };
  const netPosition = Number(fluidMoneyData.totalAssets) - Number(fluidMoneyData.totalLiabilities);

  const summary = summaryRes?.data?.summary ?? { income: 0, expenses: 0, surplus: 0, savingsRate: 0 };
  const categoryData = summaryRes?.data?.categorySpending ?? [];

  const isLoading = fluidLoading || summaryLoading;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-900">Financial Overview</h2>
      </div>

      {isLoading && <div className="text-sm text-slate-500">Loading your financial data...</div>}

      {/* 1. PRIMARY FINANCIAL SUMMARY (The 4 Core Metrics) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Balance"
          value={fluidMoneyData.totalAssets}
          icon={Wallet}
          subtitle="Sum of all asset accounts"
          color="blue"
        />
        <MetricCard
          title="Reserved Money"
          value={Number(fluidMoneyData.reservedForGoals) + Number(fluidMoneyData.upcomingExpenses)}
          icon={Lock}
          subtitle="Goals & upcoming expenses"
          color="amber"
        />
        <MetricCard
          title="Fluid Money"
          value={fluidMoneyData.fluidMoney}
          icon={Waves}
          subtitle="Freely available to spend"
          color="emerald"
          highlight
        />
        <MetricCard
          title="Net Position"
          value={netPosition}
          icon={TrendingUp}
          subtitle="Assets minus liabilities"
          color="slate"
        />
      </div>

      {/* 2. THIS MONTH + CATEGORY SPENDING */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">This Month</h3>
          <div className="space-y-5">
            <SummaryRow label="Income" amount={summary.income} isPositive />
            <SummaryRow label="Expenses" amount={summary.expenses} isPositive={false} />
            <div className="pt-4 border-t border-slate-100">
              <SummaryRow label="Surplus" amount={summary.surplus} isPositive />
            </div>
            <div className="pt-4 mt-2 bg-blue-50/50 rounded-lg p-4 border border-blue-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700">Savings Rate</span>
                <span className="text-lg font-bold text-blue-700">{summary.savingsRate}%</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${Math.max(0, Math.min(100, summary.savingsRate))}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Spending By Category Donut */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex items-center">
          {categoryData.length === 0 ? (
            <p className="text-sm text-slate-500 p-4">No expense categories logged yet this month.</p>
          ) : (
            <>
              <div className="w-1/2 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryData.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatINR(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-1/2 pl-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Spending by Category</h3>
                <div className="space-y-3">
                  {categoryData.slice(0, 5).map((cat, i) => (
                    <div key={cat.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }}></span>
                        <span className="text-slate-600">{cat.name}</span>
                      </div>
                      <span className="font-medium text-slate-900">{formatINR(cat.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. FORECAST */}
      <ForecastWidget />

      {/* 4. Fluid Money Calculation Explanation */}
      <div className="bg-slate-900 rounded-xl shadow-sm p-6 text-white relative overflow-hidden">
        <Target className="absolute -right-4 -bottom-4 text-slate-800 w-48 h-48 opacity-50 pointer-events-none" />
        <h3 className="text-lg font-semibold mb-6">How is Fluid Money calculated?</h3>
        <div className="space-y-3 font-mono text-sm relative z-10">
          <div className="flex justify-between border-b border-slate-700 pb-2">
            <span className="text-slate-400">Total Asset Balance</span>
            <span>{formatINR(fluidMoneyData.totalAssets)}</span>
          </div>
          <div className="flex justify-between text-red-400">
            <span>Upcoming Scheduled Expenses</span>
            <span>-{formatINR(fluidMoneyData.upcomingExpenses)}</span>
          </div>
          <div className="flex justify-between text-amber-400 border-b border-slate-700 pb-2">
            <span>Reserved for Goals</span>
            <span>-{formatINR(fluidMoneyData.reservedForGoals)}</span>
          </div>
          <div className="flex justify-between text-emerald-400 font-bold pt-1 text-base">
            <span>Fluid Money</span>
            <span>{formatINR(fluidMoneyData.fluidMoney)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- SUB-COMPONENTS ---
function MetricCard({ title, value, icon: Icon, subtitle, color, highlight = false }: any) {
  const colorMap: Record<string, string> = {
    blue: 'text-blue-600 bg-blue-100',
    amber: 'text-amber-600 bg-amber-100',
    emerald: 'text-emerald-600 bg-emerald-100',
    slate: 'text-slate-600 bg-slate-100',
  };
  return (
    <div
      className={`rounded-xl border p-5 shadow-sm transition-all ${
        highlight
          ? 'bg-gradient-to-br from-emerald-50 to-white border-emerald-200 shadow-emerald-100/50'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-slate-500">{title}</h3>
        <div className={`p-2 rounded-lg ${colorMap[color]}`}>
          <Icon size={18} />
        </div>
      </div>
      <div>
        <div className={`text-2xl font-bold ${highlight ? 'text-emerald-700' : 'text-slate-900'}`}>
          {formatINR(value)}
        </div>
        <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
      </div>
    </div>
  );
}

function SummaryRow({ label, amount, isPositive }: any) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      <div className="flex items-center gap-3">
        <span className="font-bold text-slate-900">{formatINR(amount)}</span>
        {isPositive ? (
          <ArrowUpRight size={14} className="text-emerald-500" />
        ) : (
          <ArrowDownRight size={14} className="text-red-500" />
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { PieChart, TrendingDown, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatINR } from '../lib/utils';
import { useBudget } from '../features/budget/api/useBudget';
import { useDashboardSummary } from '../features/dashboard/api/useDashboard';

export default function BudgetPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const { data: budgetRes, isLoading, isError } = useBudget(month, year);
  const { data: summaryRes } = useDashboardSummary(String(month), String(year));

  const budgetItems = budgetRes?.data?.items ?? [];
  const summary = summaryRes?.data?.summary ?? { income: 0, expenses: 0, surplus: 0 };
  const expectedExpenseTotal = budgetItems.reduce((sum: number, item: any) => sum + Number(item.expectedAmount), 0);

  const monthValue = `${year}-${String(month).padStart(2, '0')}`;

  const onMonthChange = (value: string) => {
    const [y, m] = value.split('-').map(Number);
    setYear(y);
    setMonth(m);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <PieChart className="text-blue-600" />
            Monthly Budget
          </h2>
          <p className="text-sm text-slate-500 mt-1">Track your expected cash flow against reality.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="month"
            value={monthValue}
            onChange={(e) => onMonthChange(e.target.value)}
            className="bg-white border border-slate-200 text-sm rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
        </div>
      </div>

      {isLoading && <div className="text-sm text-slate-500">Loading budget...</div>}
      {isError && <div className="text-sm text-red-500">Failed to load budget.</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-50 rounded-xl p-5 border border-emerald-100">
          <p className="text-sm font-medium text-emerald-800 mb-1">Actual Income (this month)</p>
          <p className="text-2xl font-bold text-emerald-900">{formatINR(summary.income)}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-5 border border-red-100">
          <p className="text-sm font-medium text-red-800 mb-1">Budgeted Expenses</p>
          <p className="text-2xl font-bold text-red-900">{formatINR(expectedExpenseTotal)}</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
          <p className="text-sm font-medium text-blue-800 mb-1">Actual Surplus</p>
          <p className="text-2xl font-bold text-blue-900">{formatINR(summary.surplus)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Actual vs Expected</h3>
          <span className="text-sm font-medium text-slate-500">
            {new Date(year, month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
          </span>
        </div>

        {budgetItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No budget items set for this month yet. Create them via the <code>POST /api/budget</code> endpoint.
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {budgetItems.map((item: any) => (
              <BudgetProgressBar key={item.id} data={item} />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <TrendingUp className="text-emerald-500" size={20} />
            <h3 className="text-lg font-semibold text-slate-900">Expected Income</h3>
          </div>
          <div className="p-5 text-sm text-slate-500">
            Configure recurring income sources via the <code>RecurringTransaction</code> API.
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <TrendingDown className="text-red-500" size={20} />
            <h3 className="text-lg font-semibold text-slate-900">Budgeted Expenses</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {budgetItems.map((item: any) => (
              <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div>
                  <h4 className="text-sm font-medium text-slate-900">{item.category?.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.isFixed ? 'Fixed' : 'Variable'}</p>
                </div>
                <div className="text-sm font-semibold text-slate-700">{formatINR(item.expectedAmount)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BudgetProgressBar({ data }: { data: any }) {
  const expected = Number(data.expectedAmount);
  const actual = Number(data.actualAmount ?? 0); // populate via analytics join if available
  const percent = expected > 0 ? (actual / expected) * 100 : 0;
  const clampedPercent = Math.min(percent, 100);
  const isOver = actual > expected;
  const isWarning = percent >= 85 && !isOver;

  const difference = Math.abs(expected - actual);
  let barColor = 'bg-blue-600';
  let textColor = 'text-slate-500';
  let message = `${formatINR(difference)} remaining`;
  let Icon: any = null;

  if (isOver) {
    barColor = 'bg-red-500';
    textColor = 'text-red-600 font-medium';
    message = `${formatINR(difference)} over budget`;
    Icon = AlertTriangle;
  } else if (isWarning) {
    barColor = 'bg-amber-500';
    textColor = 'text-amber-600';
    message = `${formatINR(difference)} remaining (Near limit)`;
  } else if (actual === expected) {
    barColor = 'bg-emerald-500';
    textColor = 'text-emerald-600';
    message = 'Perfectly on budget';
    Icon = CheckCircle2;
  }

  return (
    <div>
      <div className="flex justify-between items-end mb-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            {data.category?.name}
            {data.isFixed && <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-500 font-normal">FIXED</span>}
          </h4>
          <div className="text-xs text-slate-500 mt-0.5">
            {formatINR(actual)} / {formatINR(expected)}
          </div>
        </div>
        <div className={`text-sm font-bold ${isOver ? 'text-red-600' : 'text-slate-700'}`}>{percent.toFixed(0)}%</div>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
        <div className={`h-2.5 rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${clampedPercent}%` }}></div>
      </div>
      <div className={`mt-2 text-xs flex items-center gap-1.5 ${textColor}`}>
        {Icon && <Icon size={12} />}
        {message}
      </div>
    </div>
  );
}

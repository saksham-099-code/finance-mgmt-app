import { Target, Calendar, AlertCircle, CheckCircle2, MoreVertical, ShieldAlert } from 'lucide-react';
import { differenceInMonths, differenceInWeeks, differenceInDays, parseISO } from 'date-fns';
import { formatINR } from '../lib/utils';
import { useGoals } from '../features/goals/api/useGoals';
import { useFluidMoney, useDashboardSummary } from '../features/dashboard/api/useDashboard';

export default function GoalsPage() {
  const { data: goalsRes, isLoading, isError } = useGoals();
  const { data: summaryRes } = useDashboardSummary();

  const goals = goalsRes?.data ?? [];
  // Monthly surplus drives the affordability calculation for each goal
  const monthlySurplus = summaryRes?.data?.summary?.surplus ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Goals & Wishlist</h2>
          <p className="text-sm text-slate-500 mt-1">
            Expected Monthly Surplus: <span className="font-semibold text-slate-700">{formatINR(monthlySurplus)}</span>
          </p>
        </div>
      </div>

      {isLoading && <div className="text-sm text-slate-500">Loading your goals...</div>}
      {isError && <div className="text-sm text-red-500">Failed to load goals.</div>}
      {!isLoading && !isError && goals.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Target className="mx-auto text-slate-300 mb-3" size={32} />
          <p className="text-slate-500 text-sm">No goals yet. Create one via the API to see it here.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {goals.map((goal: any) => (
          <GoalCard key={goal.id} goal={goal} monthlySurplus={Number(monthlySurplus)} />
        ))}
      </div>
    </div>
  );
}

function GoalCard({ goal, monthlySurplus }: { goal: any; monthlySurplus: number }) {
  const targetAmount = Number(goal.targetAmount);
  const savedAmount = Number(goal.savedAmount);
  const remaining = Math.max(0, targetAmount - savedAmount);
  const progressPercent = targetAmount > 0 ? Math.min(100, (savedAmount / targetAmount) * 100) : 0;

  const hasTargetDate = !!goal.targetDate;
  const targetDateObj = hasTargetDate ? parseISO(goal.targetDate) : null;
  const today = new Date();

  const monthsLeft = targetDateObj ? Math.max(1, differenceInMonths(targetDateObj, today)) : 1;
  const weeksLeft = targetDateObj ? Math.max(1, differenceInWeeks(targetDateObj, today)) : 1;
  const daysLeft = targetDateObj ? Math.max(1, differenceInDays(targetDateObj, today)) : 1;

  const reqMonthly = remaining / monthsLeft;
  const reqWeekly = remaining / weeksLeft;
  const reqDaily = remaining / daysLeft;

  let affordabilityState: { state: string; text: string; icon: any } = {
    state: 'green',
    text: 'Affordable',
    icon: CheckCircle2,
  };
  if (remaining === 0) {
    affordabilityState = { state: 'achieved', text: 'Fully Funded!', icon: Target };
  } else if (monthlySurplus > 0 && reqMonthly > monthlySurplus) {
    affordabilityState = { state: 'red', text: 'Not realistically affordable by target date', icon: ShieldAlert };
  } else if (monthlySurplus > 0 && reqMonthly > monthlySurplus * 0.5) {
    affordabilityState = { state: 'yellow', text: 'Possible, but requires reducing discretionary spending', icon: AlertCircle };
  }

  const theme: Record<string, string> = {
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    yellow: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    achieved: 'bg-blue-50 text-blue-700 border-blue-200',
  };

  const priorityColor: Record<string, string> = {
    ESSENTIAL: 'text-purple-600 bg-purple-100',
    HIGH: 'text-orange-600 bg-orange-100',
    MEDIUM: 'text-blue-600 bg-blue-100',
    LOW: 'text-slate-600 bg-slate-100',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 border-b border-slate-100">
        <div className="flex justify-between items-start mb-2">
          <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${priorityColor[goal.priority]}`}>
            {goal.priority}
          </div>
          <button className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1 rounded transition-colors">
            <MoreVertical size={16} />
          </button>
        </div>
        <h3 className="text-lg font-bold text-slate-900 line-clamp-1">{goal.name}</h3>
        {targetDateObj && (
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
            <Calendar size={14} />
            Target: {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(targetDateObj)}
          </p>
        )}
      </div>

      <div className="p-5 space-y-5 flex-1">
        <div>
          <div className="flex justify-between items-end mb-2">
            <div>
              <div className="text-2xl font-bold text-slate-900">{formatINR(savedAmount)}</div>
              <div className="text-xs text-slate-500">saved of {formatINR(targetAmount)}</div>
            </div>
            <div className="text-sm font-semibold text-blue-600">{progressPercent.toFixed(1)}%</div>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
          </div>
          <div className="mt-2 text-sm font-medium text-slate-700 text-right">{formatINR(remaining)} remaining</div>
        </div>

        {remaining > 0 && targetDateObj && (
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Required Saving Rate</p>
            <div className="grid grid-cols-3 gap-2 text-center divide-x divide-slate-200">
              <div>
                <div className="text-sm font-bold text-slate-900">{formatINR(reqMonthly)}</div>
                <div className="text-[10px] text-slate-500 uppercase mt-0.5">/ Month</div>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">{formatINR(reqWeekly)}</div>
                <div className="text-[10px] text-slate-500 uppercase mt-0.5">/ Week</div>
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">{formatINR(reqDaily)}</div>
                <div className="text-[10px] text-slate-500 uppercase mt-0.5">/ Day</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`p-4 border-t flex items-start gap-2.5 ${theme[affordabilityState.state]}`}>
        <affordabilityState.icon size={18} className="mt-0.5 flex-shrink-0" />
        <p className="text-sm font-medium leading-tight">{affordabilityState.text}</p>
      </div>
    </div>
  );
}

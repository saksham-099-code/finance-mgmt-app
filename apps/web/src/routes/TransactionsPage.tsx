import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ArrowRightLeft, Plus, Search, MoreVertical, Wallet, Tag } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTransactions } from '../features/transactions/api/useTransactions';
import TransactionModal from '../features/transactions/TransactionModal';
import { formatINR } from '../lib/utils';

type FilterType = 'ALL' | 'INCOME' | 'EXPENSE' | 'TRANSFER';

export default function TransactionsPage() {
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: response, isLoading, isError } = useTransactions();
  const transactions = response?.data || [];

  const filteredTransactions = transactions.filter((txn: any) => {
    const matchesFilter = filter === 'ALL' || txn.type === filter;
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      txn.description?.toLowerCase().includes(searchLower) ||
      txn.category?.name.toLowerCase().includes(searchLower) ||
      txn.account?.name.toLowerCase().includes(searchLower);
    return matchesFilter && (searchQuery === '' || matchesSearch);
  });

  const TABS: { label: string; value: FilterType }[] = [
    { label: 'All Transactions', value: 'ALL' },
    { label: 'Income', value: 'INCOME' },
    { label: 'Expenses', value: 'EXPENSE' },
    { label: 'Transfers', value: 'TRANSFER' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-900">Transactions</h2>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium shadow-sm flex items-center justify-center gap-2 transition-colors"
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto no-scrollbar">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={`whitespace-nowrap px-4 py-2 text-sm font-medium rounded-md transition-all ${
                filter === tab.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search descriptions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:bg-white transition-all"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading && <div className="p-8 text-center text-slate-500">Loading transactions...</div>}
        {isError && <div className="p-8 text-center text-red-500">Failed to load transactions.</div>}

        {!isLoading && !isError && filteredTransactions.length === 0 && (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <Search className="text-slate-400" size={24} />
            </div>
            <h3 className="text-slate-900 font-medium mb-1">No transactions found</h3>
            <p className="text-slate-500 text-sm">Adjust your filters or add a new transaction.</p>
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {filteredTransactions.map((txn: any) => (
            <TransactionRow key={txn.id} transaction={txn} />
          ))}
        </div>
      </div>

      <TransactionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

function TransactionRow({ transaction: txn }: { transaction: any }) {
  const isIncome = txn.type === 'INCOME';
  const isExpense = txn.type === 'EXPENSE';
  const isTransfer = txn.type === 'TRANSFER';

  return (
    <div className="p-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
      <div className="flex items-center gap-4">
        <div
          className={`p-3 rounded-full flex-shrink-0 ${
            isIncome ? 'bg-emerald-100 text-emerald-600' : isExpense ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {isIncome && <ArrowDownRight size={20} />}
          {isExpense && <ArrowUpRight size={20} />}
          {isTransfer && <ArrowRightLeft size={20} />}
        </div>
        <div>
          <p className="text-slate-900 font-medium line-clamp-1">
            {txn.description || (isTransfer ? 'Fund Transfer' : 'Transaction')}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{format(parseISO(txn.date), 'MMM dd, yyyy')}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:gap-4 ml-14 sm:ml-0 flex-1 sm:justify-end">
        {!isTransfer && txn.category && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-md text-xs font-medium text-slate-600">
            <Tag size={12} />
            {txn.category.name}
          </div>
        )}
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 rounded-md text-xs font-medium text-slate-600">
          <Wallet size={12} />
          {isTransfer ? `${txn.fromAccount?.name} → ${txn.toAccount?.name}` : txn.account?.name}
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4 ml-14 sm:ml-0">
        <div
          className={`text-right font-semibold whitespace-nowrap ${
            isIncome ? 'text-emerald-600' : isExpense ? 'text-slate-900' : 'text-slate-600'
          }`}
        >
          {isIncome && '+'}
          {isExpense && '-'}
          {formatINR(txn.amount)}
        </div>
        <button className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-200 rounded-md opacity-0 group-hover:opacity-100 transition-all">
          <MoreVertical size={16} />
        </button>
      </div>
    </div>
  );
}

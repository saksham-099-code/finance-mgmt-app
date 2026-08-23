import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, ArrowRightLeft, TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { useAccounts, useCategories, useAddTransaction } from './api/useTransactions';

// 1. ZOD SCHEMA (Mirrors the backend API exact requirements)
const baseTransactionSchema = z.object({
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  date: z.string().min(1, 'Date is required'),
  description: z.string().max(255).optional(),
});

const standardSchema = baseTransactionSchema.extend({
  type: z.enum(['INCOME', 'EXPENSE']),
  accountId: z.string().min(1, 'Please select an account'),
  categoryId: z.string().min(1, 'Please select a category'),
});

const transferSchema = baseTransactionSchema.extend({
  type: z.literal('TRANSFER'),
  fromAccountId: z.string().min(1, 'Please select a source account'),
  toAccountId: z.string().min(1, 'Please select a destination account'),
});

// discriminatedUnion requires plain ZodObject members, so the "different accounts"
// check is applied as a .refine() on the union itself, not on transferSchema.
const transactionSchema = z.discriminatedUnion('type', [standardSchema, transferSchema]).refine(
  (data) => data.type !== 'TRANSFER' || data.fromAccountId !== data.toAccountId,
  {
    message: 'Source and destination accounts must be different',
    path: ['toAccountId'],
  }
);
type TransactionFormValues = z.infer<typeof transactionSchema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function TransactionModal({ isOpen, onClose }: Props) {
  const { data: accountsRes } = useAccounts();
  const { data: categoriesRes } = useCategories();
  const addTransaction = useAddTransaction();

  const accounts = accountsRes?.data ?? [];
  const categories = categoriesRes?.data ?? [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'EXPENSE',
      date: format(new Date(), 'yyyy-MM-dd'),
      amount: undefined,
      description: '',
      accountId: '',
      categoryId: '',
    } as any,
  });

  if (!isOpen) return null;

  const selectedType = watch('type');
  const filteredCategories = categories.filter((cat: any) => cat.type === selectedType);

  const onSubmit = async (data: TransactionFormValues) => {
    try {
      // Convert the local date input into a full ISO 8601 string the backend expects
      const payload = { ...data, date: new Date(data.date).toISOString() };
      await addTransaction.mutateAsync(payload);
      reset();
      onClose();
    } catch (error) {
      console.error('Failed to submit transaction', error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="flex justify-between items-center p-5 border-b border-slate-100">
          <h2 className="text-xl font-semibold text-slate-800">Add Transaction</h2>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">
          {/* TYPE SELECTOR */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setValue('type', type);
                  setValue('accountId' as any, '');
                  setValue('categoryId' as any, '');
                  if (type === 'TRANSFER') {
                    setValue('fromAccountId' as any, '');
                    setValue('toAccountId' as any, '');
                  }
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                  selectedType === type ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {type === 'EXPENSE' && <TrendingDown size={16} className={selectedType === type ? 'text-red-500' : ''} />}
                {type === 'INCOME' && <TrendingUp size={16} className={selectedType === type ? 'text-emerald-500' : ''} />}
                {type === 'TRANSFER' && <ArrowRightLeft size={16} className={selectedType === type ? 'text-blue-500' : ''} />}
                {type.charAt(0) + type.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* AMOUNT & DATE */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Amount</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₹</span>
                <input
                  type="number"
                  step="0.01"
                  {...register('amount')}
                  className={`w-full pl-8 pr-3 py-2.5 bg-slate-50 border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                    errors.amount ? 'border-red-300 focus:ring-red-200' : 'border-slate-200 focus:ring-blue-200 focus:border-blue-500'
                  }`}
                  placeholder="0.00"
                />
              </div>
              {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message as string}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Date</label>
              <div className="relative">
                <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  {...register('date')}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 focus:bg-white transition-all"
                />
              </div>
              {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message as string}</p>}
            </div>
          </div>

          {/* EXPENSE / INCOME FIELDS */}
          {selectedType !== 'TRANSFER' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Account</label>
                <select
                  {...register('accountId' as any)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:bg-white transition-all"
                >
                  <option value="">Select account...</option>
                  {accounts.map((acc: any) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
                {(errors as any).accountId && (
                  <p className="text-red-500 text-xs mt-1">{(errors as any).accountId.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">Category</label>
                <select
                  {...register('categoryId' as any)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:bg-white transition-all"
                >
                  <option value="">Select category...</option>
                  {filteredCategories.map((cat: any) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {(errors as any).categoryId && (
                  <p className="text-red-500 text-xs mt-1">{(errors as any).categoryId.message}</p>
                )}
              </div>
            </div>
          )}

          {/* TRANSFER FIELDS */}
          {selectedType === 'TRANSFER' && (
            <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-xl space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">From Account</label>
                <select
                  {...register('fromAccountId' as any)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select source...</option>
                  {accounts.map((acc: any) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
                {(errors as any).fromAccountId && (
                  <p className="text-red-500 text-xs mt-1">{(errors as any).fromAccountId.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">To Account</label>
                <select
                  {...register('toAccountId' as any)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option value="">Select destination...</option>
                  {accounts.map((acc: any) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
                {(errors as any).toAccountId && (
                  <p className="text-red-500 text-xs mt-1">{(errors as any).toAccountId.message}</p>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Description (Optional)</label>
            <input
              type="text"
              {...register('description')}
              placeholder="What was this for?"
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || addTransaction.isPending}
              className={`w-full py-3 px-4 rounded-xl text-white font-medium shadow-sm transition-all flex justify-center items-center gap-2
                ${selectedType === 'EXPENSE' ? 'bg-red-600 hover:bg-red-700' : ''}
                ${selectedType === 'INCOME' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                ${selectedType === 'TRANSFER' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                disabled:opacity-70 disabled:cursor-not-allowed
              `}
            >
              {isSubmitting || addTransaction.isPending
                ? 'Saving...'
                : `Add ${selectedType.charAt(0) + selectedType.slice(1).toLowerCase()}`}
            </button>
            {addTransaction.isError && (
              <p className="text-red-500 text-xs mt-2 text-center">{(addTransaction.error as Error).message}</p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

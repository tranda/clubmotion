import { router } from '@inertiajs/react';
import Layout from '../../../Components/Layout';
import { __, numberLocale } from '../../../i18n';

const BUCKETS = ['cash', 'bank', 'cash_eur', 'eur'];
const BUCKET_LABELS = { cash: __('Cash RSD'), bank: __('Bank RSD'), cash_eur: __('Cash EUR'), eur: __('Bank EUR') };

function fmt(value) {
    const n = Number(value ?? 0);
    if (Number.isNaN(n)) return fmt(0);
    return n.toLocaleString(numberLocale('en-US'), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function AnnualReport({ year, totals, monthly, categories, members, availableYears }) {
    const navigate = (newYear) => {
        router.get('/ledger/reports/annual', { year: newYear }, { preserveState: false });
    };

    return (
        <Layout>
            <div className="py-4 max-w-7xl mx-auto">
                <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Annual Report')}</h1>
                    <div className="flex flex-wrap gap-2 items-center">
                        <select
                            value={year}
                            onChange={(e) => navigate(Number(e.target.value))}
                            className="px-3 py-2 border border-gray-300 rounded-lg"
                        >
                            {availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
                            {!availableYears.includes(Number(year)) && <option value={year}>{year}</option>}
                        </select>
                        <a
                            href={`/ledger/reports/annual/pdf?year=${year}`}
                            className="px-3 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
                        >
                            {__('Download PDF')}
                        </a>
                        <a
                            href={`/ledger/reports/annual/excel?year=${year}`}
                            className="px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                            {__('Download Excel')}
                        </a>
                    </div>
                </div>

                {/* Year header totals */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                    {BUCKETS.map((b) => (
                        <div key={b} className="bg-white rounded-lg shadow p-4">
                            <div className="text-xs uppercase text-gray-500 font-semibold">{BUCKET_LABELS[b]}</div>
                            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                                <div className="text-gray-600">{__('Opening')}</div>
                                <div className="text-right tabular-nums">{fmt(totals.opening[b])}</div>
                                <div className="text-green-700">{__('Income')}</div>
                                <div className="text-right tabular-nums text-green-700">+{fmt(totals.income[b])}</div>
                                <div className="text-red-700">{__('Expenses')}</div>
                                <div className="text-right tabular-nums text-red-700">-{fmt(totals.expense[b])}</div>
                                <div className="font-semibold border-t border-gray-100 pt-1">{__('Closing')}</div>
                                <div className={`text-right font-semibold tabular-nums border-t border-gray-100 pt-1 ${totals.closing[b] >= 0 ? 'text-gray-900' : 'text-red-700'}`}>
                                    {fmt(totals.closing[b])}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Monthly grid */}
                <div className="bg-white rounded-lg shadow overflow-x-auto mb-6">
                    <div className="px-4 py-2 text-xs uppercase text-gray-500 font-semibold border-b">{__('Monthly breakdown')}</div>
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 uppercase text-xs">
                                <th className="px-3 py-2 text-left">{__('Month')}</th>
                                <th className="px-3 py-2 text-right" colSpan={BUCKETS.length}>{__('Income')}</th>
                                <th className="px-3 py-2 text-right" colSpan={BUCKETS.length}>{__('Expense')}</th>
                                <th className="px-3 py-2 text-right" colSpan={BUCKETS.length}>{__('Closing')}</th>
                            </tr>
                            <tr className="bg-gray-50 text-gray-500 text-xs">
                                <th></th>
                                {['income', 'expense', 'closing'].flatMap((section) =>
                                    BUCKETS.map((b) => (
                                        <th key={`${section}-${b}`} className="px-3 py-1 text-right font-normal whitespace-nowrap">
                                            {BUCKET_LABELS[b]}
                                        </th>
                                    ))
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {monthly.map((m) => (
                                <tr key={m.month} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="px-3 py-2">{m.name}</td>
                                    {BUCKETS.map((b) => (
                                        <td key={`income-${b}`} className="px-3 py-2 text-right tabular-nums text-green-700">{fmt(m.income[b])}</td>
                                    ))}
                                    {BUCKETS.map((b) => (
                                        <td key={`expense-${b}`} className="px-3 py-2 text-right tabular-nums text-red-700">{fmt(m.expense[b])}</td>
                                    ))}
                                    {BUCKETS.map((b) => (
                                        <td key={`closing-${b}`} className="px-3 py-2 text-right tabular-nums">{fmt(m.closing[b])}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Categories */}
                <div className="bg-white rounded-lg shadow overflow-x-auto mb-6">
                    <div className="px-4 py-2 text-xs uppercase text-gray-500 font-semibold border-b">{__('Per category')}</div>
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 uppercase text-xs">
                                <th className="px-3 py-2 text-left">{__('Category')}</th>
                                <th className="px-3 py-2 text-right">{__('Income')}</th>
                                <th className="px-3 py-2 text-right">{__('Expense')}</th>
                                <th className="px-3 py-2 text-right">{__('Net')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.length === 0 && (
                                <tr><td colSpan="4" className="px-3 py-6 text-center text-gray-400">{__('No data for :year.', { year })}</td></tr>
                            )}
                            {categories.map((c, i) => (
                                <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="px-3 py-2">{c.name}</td>
                                    <td className="px-3 py-2 text-right tabular-nums text-green-700">{fmt(c.income_total)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums text-red-700">{fmt(c.expense_total)}</td>
                                    <td className={`px-3 py-2 text-right tabular-nums font-semibold ${c.net >= 0 ? 'text-gray-900' : 'text-red-700'}`}>
                                        {fmt(c.net)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Members */}
                <div className="bg-white rounded-lg shadow overflow-x-auto">
                    <div className="px-4 py-2 text-xs uppercase text-gray-500 font-semibold border-b">{__('Member contributions (income)')}</div>
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 uppercase text-xs">
                                <th className="px-3 py-2 text-left">{__('Member')}</th>
                                <th className="px-3 py-2 text-right">{__('Membership')}</th>
                                <th className="px-3 py-2 text-right">{__('Registration')}</th>
                                <th className="px-3 py-2 text-right">{__('Other')}</th>
                                <th className="px-3 py-2 text-right">{__('Total')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {members.length === 0 && (
                                <tr><td colSpan="5" className="px-3 py-6 text-center text-gray-400">{__('No member-linked income for :year.', { year })}</td></tr>
                            )}
                            {members.map((m) => (
                                <tr key={m.id} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="px-3 py-2">{m.name}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{fmt(m.membership)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{fmt(m.registration)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{fmt(m.other)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums font-semibold">{fmt(m.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </Layout>
    );
}
